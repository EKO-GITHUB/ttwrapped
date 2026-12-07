import { writeFile } from "node:fs/promises";
import { loadEnvFile } from "node:process";
import { parseArgs } from "node:util";
import { format, resolveConfig } from "prettier";
import { MIN_PEOPLE, SCALES, SCALE_IDS } from "@/lib/habit_counts/scales";
import { Shift, add_up, count, count_people, find_shifts } from "@/lib/habit_counts/server/check_batches";
import { get_counts_path } from "@/lib/habit_counts/server/counts_config";
import { open_blob, parse_counts } from "@/lib/habit_counts/server/counts_file";

const TOTALS_PATH = "src/stores/story/habit_totals.json";

update_habit_totals().catch((error: unknown) => {
  console.error(`habits:update failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

/**
 * Copies the counts of production into the app. The repository is public, and a few people's counts would say too much
 * about each of them, so nothing is written until every scale has enough. `--without=2027-02` leaves out the batch begun in
 * that month; `--anyway` accepts batches that are unlike the ones before.
 */
async function update_habit_totals() {
  const { values } = parseArgs({
    options: { without: { type: "string", multiple: true, default: [] }, anyway: { type: "boolean", default: false } },
  });
  loadEnvFile(".env.local");
  const file = await open_blob(get_counts_path(true)).read();
  if (!file) return console.log("Nobody has shared their habits yet.");

  const all = parse_counts(file.text).batches;
  const unknown = values.without.filter((month) => !all.some(({ from }) => from === month));
  if (unknown.length > 0) throw new Error(`There is no batch from ${unknown.join(", ")}`);
  const batches = all.filter(({ from }) => !values.without.includes(from));
  const people = count_people(batches);
  const counts = add_up(batches);
  for (const batch of batches) console.log(`From ${batch.from}: ${batch.people} people`);

  const missing = SCALE_IDS.filter((id) => count(counts[id]) < MIN_PEOPLE);
  for (const id of missing) console.log(`${SCALES[id].label}: ${count(counts[id])} of ${MIN_PEOPLE} people`);

  const shifts = find_shifts(batches);
  for (const shift of shifts) console.warn(describe_shift(shift));
  if (shifts.length > 0) console.warn("Did TikTok change its file? Run pnpm schema:check on a new one.");
  const is_doubtful = shifts.some((shift) => shift.kind === "steps") && !values.anyway;
  if (is_doubtful) console.warn("Leave a month out with --without=<month>, or use --anyway.");
  if (missing.length > 0 || is_doubtful) return console.log("Nothing was written.");

  const options = await resolveConfig(TOTALS_PATH);
  await writeFile(TOTALS_PATH, await format(JSON.stringify({ people, counts }), { ...options, filepath: TOTALS_PATH }));
  console.log(`Wrote ${TOTALS_PATH}. People are compared with them once it is committed and deployed.`);
}

function describe_shift({ kind, from, scale, before, now }: Shift) {
  const [share_before, share_now] = [before, now].map((share) => `${Math.round(share * 100)}%`);
  return kind === "steps"
    ? `${SCALES[scale].label}: people from ${from} are unlike those before, ${share_now} on the lowest step instead of ${share_before}.`
    : `${SCALES[scale].label}: only ${share_now} of the people from ${from} could be counted, ${share_before} before.`;
}

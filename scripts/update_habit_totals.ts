import { writeFile } from "node:fs/promises";
import { loadEnvFile } from "node:process";
import { format, resolveConfig } from "prettier";
import { MIN_PEOPLE, SCALES, SCALE_IDS } from "@/lib/habit_counts/scales";
import { get_counts_path } from "@/lib/habit_counts/server/counts_config";
import { open_blob, parse_counts } from "@/lib/habit_counts/server/counts_file";

const TOTALS_PATH = "src/stores/story/habit_totals.json";

update_habit_totals().catch((error: unknown) => {
  console.error(`habits:update failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

/**
 * Copies the counts of production into the app. The repository is public, and a few people's counts would say too much
 * about each of them, so nothing is written or printed but the number of people until every scale has enough.
 */
async function update_habit_totals() {
  loadEnvFile(".env.local");
  const file = await open_blob(get_counts_path(true)).read();
  if (!file) return console.log("Nobody has shared their habits yet.");

  const { people, counts } = parse_counts(file.text);
  const missing = SCALE_IDS.map((id) => ({ id, people: counts[id].reduce((sum, count) => sum + count, 0) })).filter(
    (scale) => scale.people < MIN_PEOPLE,
  );
  console.log(`${people} people have shared their habits.`);
  if (missing.length > 0) {
    for (const scale of missing) console.log(`${SCALES[scale.id].label}: ${scale.people} of ${MIN_PEOPLE} people`);
    return console.log("Nothing was written: every habit needs enough people first.");
  }

  const options = await resolveConfig(TOTALS_PATH);
  await writeFile(TOTALS_PATH, await format(JSON.stringify({ people, counts }), { ...options, filepath: TOTALS_PATH }));
  console.log(`Wrote ${TOTALS_PATH}. People are compared with them once it is committed and deployed.`);
}

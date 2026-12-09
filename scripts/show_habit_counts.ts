import { parseArgs } from "node:util";
import { describe_counts } from "@/lib/habit_counts/server/describe_counts";
import { read_habit_counts } from "./read_habit_counts";

show_habit_counts().catch((error: unknown) => {
  console.error(`habits:show failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

/** Prints what people shared and changes nothing. `--preview` is for what was counted on previews of the site. */
async function show_habit_counts() {
  const { values } = parseArgs({ options: { preview: { type: "boolean", default: false } } });
  const counts = await read_habit_counts(!values.preview);
  console.log(counts ? describe_counts(counts).join("\n") : "Nobody has shared their habits yet.");
}

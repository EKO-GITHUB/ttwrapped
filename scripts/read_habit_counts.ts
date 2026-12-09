import { loadEnvFile } from "node:process";
import { get_counts_path } from "@/lib/habit_counts/server/counts_config";
import { open_blob, parse_counts } from "@/lib/habit_counts/server/counts_file";

const HOW_TO_LINK =
  "this folder isn't linked to the project on Vercel. Run `vercel link` in an empty folder, choose the project and copy the " +
  "new .vercel folder here. Linking this folder itself would replace .env.local.";

/** What people shared, or null when nobody has yet. */
export async function read_habit_counts(is_production: boolean) {
  loadEnvFile(".env.local");
  try {
    const file = await open_blob(get_counts_path(is_production)).read();
    return file && parse_counts(file.text);
  } catch (error) {
    const is_unlinked = error instanceof Error && error.message.includes("No blob credentials");
    throw is_unlinked ? new Error(HOW_TO_LINK, { cause: error }) : error;
  }
}

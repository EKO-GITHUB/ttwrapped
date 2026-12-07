import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { set_texts } from "@/i18n/texts";
import page from "@/messages/en/page.json";
import { read_zip } from "@/stores/parse_file";

set_texts("en", { page });

export const SCHEMA_SAMPLES_DIR = "schema_samples";
export const schema_samples_path = path.resolve(process.cwd(), SCHEMA_SAMPLES_DIR);

/** Top-level *.json and *.zip files in schema_samples/, sorted by name; null when the folder does not exist. */
export async function list_schema_samples(): Promise<string[] | null> {
  try {
    const entries = await readdir(schema_samples_path, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && /\.(json|zip)$/i.test(entry.name))
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/** Reads and parses one export. A ZIP is opened like the app does it; error messages never quote file contents. */
export async function read_schema_sample(file_name: string): Promise<unknown> {
  const file_path = path.join(schema_samples_path, file_name);
  if (!file_name.toLowerCase().endsWith(".zip")) return parse_json(await readFile(file_path, "utf8"));

  const content = await read_zip(await readFile(file_path));
  if (content.format === "txt") throw new Error("a TXT export; the schema describes JSON exports only");
  return parse_json(content.text);
}

export function get_no_samples_message(files: string[] | null): string {
  const instruction =
    files === null
      ? `The ${SCHEMA_SAMPLES_DIR}/ folder does not exist. Create it in the project root and put TikTok data exports (JSON or ZIP) into it.`
      : `No *.json or *.zip files found in ${SCHEMA_SAMPLES_DIR}/. Put TikTok data exports (JSON or ZIP) into it.`;
  return `${instruction}\nThe folder is gitignored because exports contain personal data.`;
}

export function get_error_message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function parse_json(json_text: string): unknown {
  try {
    return JSON.parse(json_text.replace(/^﻿/, ""));
  } catch {
    throw new Error("not valid JSON");
  }
}

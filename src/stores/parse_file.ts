import type { Upload_Phase } from "./types";

/**
 * Reads a JSON file or the JSON inside a ZIP archive and parses it. `enter_phase` is awaited when reading is done and
 * parsing starts, so the caller can show the new phase before the synchronous `JSON.parse` blocks the main thread.
 */
export async function parse_file(file: File, enter_phase: (phase: Upload_Phase) => Promise<void>): Promise<unknown> {
  const extension = file.name.toLowerCase().split(".").pop();

  if (extension !== "json" && extension !== "zip") {
    throw new Error("Please select a valid JSON or ZIP file");
  }

  const json_content = await extract_json_content(file, extension);
  await enter_phase("parsing");
  return parse_json_content(json_content);
}

async function extract_json_content(file: File, extension: string): Promise<string> {
  if (extension === "zip") {
    return extract_from_zip(file);
  } else {
    return read_json_file(file);
  }
}

export async function extract_from_zip(data: Blob | Uint8Array): Promise<string> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(data);
  const json_entries = Object.entries(zip.files).filter(([name, entry]) => name.endsWith(".json") && !entry.dir);
  const json_entry = json_entries.find(([name]) => name.includes("user_data")) ?? json_entries[0];

  if (!json_entry) {
    throw new Error("No JSON file found in the ZIP archive");
  }

  const [, json_file] = json_entry;
  return await json_file.async("string");
}

async function read_json_file(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error("Error reading file"));
    reader.readAsText(file);
  });
}

function parse_json_content(json_content: string): unknown {
  try {
    return JSON.parse(json_content);
  } catch (err) {
    throw new Error("Invalid JSON file format: " + (err instanceof Error ? err.message : "parsing failed"));
  }
}

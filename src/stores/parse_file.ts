import { file_errors, name_file_in_error } from "./load_error";
import { Txt_File, get_txt_subsection, has_no_data, parse_txt_export } from "./parse_txt_export";
import { recognize_txt } from "./recognize_txt";
import type { Chosen_File, Export_Format, Upload_Phase } from "./types";

/**
 * `only_file` is the name of the one TXT file that was read, when there is no more than one. `name` is there when several
 * files were chosen. `has_unknown_files` when TikTok translated the files and only some were recognized.
 */
type Parsed_File = {
  data: unknown;
  format: Export_Format;
  only_file?: string;
  name?: string;
  has_unknown_files?: boolean;
};

/** `is_recognized` when the files were found by what is in them, so their names are ours. */
type Export_Text =
  | { format: "json"; text: string }
  | { format: "txt"; files: Txt_File[]; is_recognized?: boolean; has_unknown_files?: boolean };

type File_Type = "zip" | "json" | "txt" | "web_page" | "pdf" | "other";

/** The second is an empty ZIP. */
const ZIP_STARTS = ["PK\u0003\u0004", "PK\u0005\u0006"];

/** What is added to the name of a second file: "Watch History (1).txt". A number after "_" is a part of the same list. */
const BROWSER_COPY = /(?:\s*\(\d+\)|\s+-?\s*copy(?: \d+)?)(?=\.txt$)/i;

/** A TXT export TTWrapped can read has at least this share of files with names it knows. A few names are international. */
const KNOWN_TXT_SHARE = 0.25;

/**
 * Reads every export among the files. Loose TXT files are one export together, or several when a name comes up twice. Of a
 * folder, only files with names TikTok gives are read.
 */
export async function parse_files(
  chosen: Chosen_File[],
  enter_phase: (phase: Upload_Phase) => Promise<void>,
): Promise<Parsed_File[]> {
  const [first] = chosen;
  if (first && chosen.length === 1 && !is_in_folder(first)) return [await parse_file(first.file, enter_phase)];

  const files = find_export_files(chosen);
  if (files.length === 0) throw file_errors.folder_without_data();

  const contents: { name: string; content: Export_Text }[] = [];
  const txt_files: Txt_File[] = [];
  const problems: unknown[] = [];
  let has_recognized_files = false;
  for (const { file, path } of files) {
    try {
      const content = await read_file(file);
      if (content.format === "json" || content.files.length !== 1 || /\.zip$/i.test(path)) {
        contents.push({ name: file.name, content });
        continue;
      }
      const folder = path.slice(0, path.length - get_file_name(path).length);
      for (const { path: name, text } of content.files) {
        txt_files.push({ path: content.is_recognized ? `${folder}${name}` : path, text });
      }
      if (content.is_recognized) has_recognized_files = true;
    } catch (error) {
      const named = name_file_in_error(error, get_file_name(path));
      if (!/\.txt$/i.test(path)) throw named;
      problems.push(named);
    }
  }
  if (contents.length === 0 && txt_files.length === 0) {
    throw files.every(is_in_folder) ? file_errors.folder_without_data() : problems[0];
  }

  await enter_phase("parsing");
  const parsed: Parsed_File[] = contents.map(({ name, content }) => {
    try {
      return content.format === "json"
        ? { data: parse_json(content.text), format: "json", name }
        : { ...parse_txt(content), name };
    } catch (error) {
      throw name_file_in_error(error, name);
    }
  });
  const has_unknown_files = has_recognized_files && problems.length > 0;
  for (const group of group_txt_files(txt_files)) parsed.push(parse_txt({ files: group, has_unknown_files }));
  return parsed;
}

/**
 * Reads an export (a JSON or TXT file, or a ZIP with either) into the shape of the JSON export. `enter_phase` is awaited
 * when reading is done and parsing starts, so the caller can show the new phase before parsing blocks the main thread.
 * Throws a `File_Error` that says what is wrong with the file.
 */
export async function parse_file(
  file: File,
  enter_phase: (phase: Upload_Phase) => Promise<void>,
): Promise<Parsed_File> {
  const content = await read_file(file);
  await enter_phase("parsing");
  if (content.format === "json") return { data: parse_json(content.text), format: "json" };

  const [first_file, ...more_files] = content.files;
  if (!first_file || more_files.length > 0) return parse_txt(content);

  const only_file = get_file_name(first_file.path);
  if (has_no_data(first_file.text)) throw file_errors.txt_without_data(only_file);
  return { ...parse_txt(content), only_file };
}

function parse_txt({ files, has_unknown_files }: { files: Txt_File[]; has_unknown_files?: boolean }): Parsed_File {
  return { data: parse_txt_export(files), format: "txt", ...(has_unknown_files && { has_unknown_files }) };
}

/** Finds the export in a ZIP: TikTok's JSON file, else its TXT files, in other languages only some, else any JSON file. */
export async function read_zip(data: Blob | Uint8Array): Promise<Export_Text> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(data).catch((error: unknown) => {
    throw file_errors.unreadable_zip(error);
  });
  const entries = Object.values(zip.files).filter((entry) => !entry.dir && !is_macos_metadata(entry.name));
  const with_extension = (extension: string) =>
    entries.filter((entry) => entry.name.toLowerCase().endsWith(`.${extension}`));
  const read = (entry: (typeof entries)[number]) =>
    entry.async("string").catch((error: unknown) => {
      throw file_errors.unreadable_zip(error);
    });

  const json_files = with_extension("json");
  const tiktok_json = json_files.find((entry) => entry.name.includes("user_data"));
  if (tiktok_json) return { format: "json", text: await read(tiktok_json) };

  const txt_files = with_extension("txt");
  const known_txt_files = txt_files.filter((entry) => get_txt_subsection(entry.name));
  if (known_txt_files.length > 0 && known_txt_files.length >= txt_files.length * KNOWN_TXT_SHARE) {
    const files: Txt_File[] = [];
    for (const entry of known_txt_files) files.push({ path: entry.name, text: await read(entry) });
    return { format: "txt", files };
  }

  const recognized: Txt_File[] = [];
  let has_tiktok_files = false;
  for (const entry of txt_files) {
    const text = await read(entry);
    const file = recognize_txt(text);
    if (file) recognized.push(file);
    if (/tiktok/i.test(entry.name) || text.includes("tiktok")) has_tiktok_files = true;
  }
  if (recognized.some(({ path }) => get_txt_subsection(path) === "Watch History")) {
    const has_unknown_files = recognized.length < txt_files.length;
    return { format: "txt", files: recognized, is_recognized: true, has_unknown_files };
  }

  const [other_json] = json_files;
  if (other_json) return { format: "json", text: await read(other_json) };
  if (has_tiktok_files) throw file_errors.unknown_language();

  const [inner_zip] = with_extension("zip");
  throw inner_zip ? file_errors.zip_in_zip(get_file_name(inner_zip.name)) : file_errors.zip_without_data();
}

async function read_file(file: File): Promise<Export_Text> {
  if (file.size === 0) throw file_errors.empty();

  const extension = get_extension(file.name);
  switch (await detect_file_type(file, extension)) {
    case "zip":
      return read_zip(file);
    case "json":
      return { format: "json", text: await open_file(file.text()) };
    case "txt": {
      const text = await open_file(file.text());
      if (get_txt_subsection(file.name)) return { format: "txt", files: [{ path: file.name, text }] };
      const recognized = recognize_txt(text);
      if (!recognized) throw file_errors.unknown_txt();
      return { format: "txt", files: [recognized], is_recognized: true };
    }
    case "web_page":
      throw file_errors.web_page();
    case "pdf":
      throw file_errors.pdf();
    case "other":
      throw file_errors.other_type(extension);
  }
}

/** Goes by how the file starts, since downloads and phones change names, and by its extension only after that. */
async function detect_file_type(file: File, extension: string | null): Promise<File_Type> {
  const start = new TextDecoder().decode(await open_file(file.slice(0, 1024).arrayBuffer())).trimStart();
  if (ZIP_STARTS.some((zip_start) => start.startsWith(zip_start))) return "zip";
  if (start.startsWith("%PDF")) return "pdf";
  if (/^<(!doctype|html|head|body|\?xml|!--)/i.test(start)) return "web_page";
  if (/^[{[]/.test(start)) return "json";
  return extension === "zip" || extension === "json" || extension === "txt" ? extension : "other";
}

async function open_file<T>(reading: Promise<T>): Promise<T> {
  return reading.catch((error: unknown) => {
    throw file_errors.unopened(error);
  });
}

function parse_json(text: string): unknown {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw file_errors.invalid_json(error);
  }
}

/** Everything chosen on its own. Of a folder, files with TikTok's names, or any TXT file when there are none. */
function find_export_files(chosen: Chosen_File[]) {
  const files = chosen.filter((item) => !is_in_folder(item) || is_export_name(item.path));
  return files.length > 0 ? files : chosen.filter(({ path }) => /\.txt$/i.test(path) && !is_macos_metadata(path));
}

function is_in_folder({ path }: Chosen_File) {
  return path.includes("/");
}

function is_export_name(path: string) {
  const name = get_file_name(path);
  if (is_macos_metadata(path)) return false;
  return (
    /tiktok.*\.zip$/i.test(name) ||
    /^user_data.*\.json$/i.test(name) ||
    (/\.txt$/i.test(name) && !!get_txt_subsection(name))
  );
}

/**
 * Two "Watch History.txt" are from two exports, and would count twice in one. TikTok writes "TikTok/Your Activity/Watch
 * History.txt", so files whose folders are in the same folder belong together.
 */
function group_txt_files(files: Txt_File[]): Txt_File[][] {
  const groups: { folder: string; names: Set<string>; files: Txt_File[] }[] = [];
  for (const file of files.toSorted((a, b) => (a.path < b.path ? -1 : 1))) {
    const folder = file.path.split("/").slice(0, -2).join("/");
    const name = get_file_name(file.path).replace(BROWSER_COPY, "").toLowerCase();
    const group = groups.find((other) => other.folder === folder && !other.names.has(name));
    if (group) {
      group.names.add(name);
      group.files.push(file);
    } else {
      groups.push({ folder, names: new Set([name]), files: [file] });
    }
  }
  return groups.map((group) => group.files);
}

/** macOS adds "__MACOSX/._user_data.json" and the like to the ZIPs it makes. */
function is_macos_metadata(path: string): boolean {
  return path.startsWith("__MACOSX/") || get_file_name(path).startsWith("._");
}

function get_file_name(path: string): string {
  return path.split(/[\\/]/).at(-1) ?? path;
}

function get_extension(file_name: string): string | null {
  return /\.([a-z0-9]{1,8})$/i.exec(file_name)?.[1]?.toLowerCase() ?? null;
}

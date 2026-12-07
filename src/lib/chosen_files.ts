import { file_errors } from "@/stores/load_error";
import type { Chosen_File } from "@/stores/types";

/** Enough for an unpacked export beside others, and an end for somebody who drops a whole disk. */
const MOST_FILES = 5000;

export function list_input_files(input: HTMLInputElement): Chosen_File[] {
  const files = Array.from(input.files ?? [], (file) => ({ file, path: file.name }));
  // Without this, choosing the same file again after an error does nothing.
  input.value = "";
  return files;
}

/**
 * Safari unpacks ZIPs by itself, so what people have to drop is often a folder. One without any export gives no files. Throws a
 * `File_Error` when the browser can't read it.
 */
export function list_dropped_files(dropped: DataTransfer): Promise<Chosen_File[]> {
  return read_dropped_files(dropped).catch((error: unknown) => {
    throw file_errors.unopened(error, "folder");
  });
}

async function read_dropped_files({ items, files }: DataTransfer): Promise<Chosen_File[]> {
  // The browser empties the list as soon as this function waits for anything.
  const entries = Array.from(items, (item) => item.webkitGetAsEntry?.()).filter((entry) => entry != null);
  const loose_files = Array.from(files, (file) => ({ file, path: file.name }));
  if (!entries.some((entry) => entry.isDirectory)) return loose_files;

  const found: Chosen_File[] = [];
  const waiting = entries;
  for (let entry = waiting.shift(); entry && found.length < MOST_FILES; entry = waiting.shift()) {
    if (is_directory(entry)) waiting.push(...(await read_directory(entry)));
    else if (is_file(entry) && /\.(zip|json|txt)$/i.test(entry.name)) {
      const path = entry.fullPath.replace(/^\//, "");
      found.push({ file: await read_entry(entry), path: path.includes("/") ? path : entry.name });
    }
  }
  return found;
}

function is_directory(entry: FileSystemEntry): entry is FileSystemDirectoryEntry {
  return entry.isDirectory;
}

function is_file(entry: FileSystemEntry): entry is FileSystemFileEntry {
  return entry.isFile;
}

function read_entry(entry: FileSystemFileEntry) {
  return new Promise<File>((resolve, reject) => entry.file(resolve, reject));
}

/** Chrome gives at most 100 entries at a time, so this asks until there are no more. */
async function read_directory(entry: FileSystemDirectoryEntry) {
  const reader = entry.createReader();
  const entries: FileSystemEntry[] = [];
  for (;;) {
    const part = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
    if (part.length === 0) return entries;
    entries.push(...part);
  }
}

/** Why a file or the demo couldn't be loaded: what is wrong, what to do about it, and the error behind it, if any. */
export type Load_Error = { title: string; advice: string; details?: string };

/** An error whose cause is known well enough to say what to do about it. */
export class File_Error extends Error {
  constructor(readonly load_error: Load_Error) {
    super(load_error.title);
    this.name = "File_Error";
  }
}

const CHOOSE_EXPORT =
  "Choose the ZIP you got from TikTok's “Download your data” page, or a .json or .txt file from inside it.";
const DOWNLOAD_AGAIN = "Download your data from TikTok again, then choose the new ZIP.";

export const file_errors = {
  empty: () =>
    new File_Error({ title: "This file is empty", advice: `The download may have stopped early. ${DOWNLOAD_AGAIN}` }),

  web_page: () =>
    new File_Error({
      title: "That's a web page (HTML), not your TikTok data",
      advice: `${CHOOSE_EXPORT} If TikTok gave you this file, the download didn't work: start it again.`,
    }),

  pdf: () => new File_Error({ title: "That's a PDF, not your TikTok data", advice: CHOOSE_EXPORT }),

  other_type: (extension: string | null) =>
    new File_Error({
      title: extension ? `TTWrapped can't read .${extension} files` : "TTWrapped can't read this kind of file",
      advice: CHOOSE_EXPORT,
    }),

  unopened: (error: unknown, what: "file" | "folder" = "file") =>
    new File_Error({
      title: `Your browser couldn't open this ${what}`,
      advice:
        "It may have been moved or deleted, or it is in cloud storage such as iCloud Drive or Google Drive. Save it on this device, then choose it again.",
      details: get_error_text(error),
    }),

  unreadable_zip: (error: unknown) =>
    new File_Error({
      title: "This ZIP can't be opened",
      advice: `It is damaged, incomplete or protected with a password. ${DOWNLOAD_AGAIN}`,
      details: get_error_text(error),
    }),

  folder_without_data: () =>
    new File_Error({
      title: "There is no TikTok data in this folder",
      advice:
        "Choose the ZIP you got from TikTok's “Download your data” page, or the folder it was unpacked to. Names are usually “TikTok_Data” or “user_data_tiktok.json”.",
    }),

  zip_in_zip: (inner_name: string) =>
    new File_Error({
      title: "There is another ZIP inside this one",
      advice: `Unzip this file, then choose “${inner_name}” from inside it.`,
    }),

  zip_without_data: () =>
    new File_Error({
      title: "There is no TikTok data in this ZIP",
      advice:
        "Choose the ZIP you got from TikTok's “Download your data” page. Its name usually starts with “TikTok_Data”.",
    }),

  unknown_language: () =>
    new File_Error({
      title: "TTWrapped can't read TXT exports in this language",
      advice:
        "TikTok translates its TXT files, and TTWrapped only knows the English and Dutch ones. Request your data again and choose JSON as the file format, which works in every language.",
    }),

  unknown_txt: () =>
    new File_Error({
      title: "TTWrapped doesn't know this TXT file",
      advice:
        "It recognizes TikTok's TXT files by their English or Dutch names, such as “Watch History.txt”. Choose the whole ZIP from TikTok, or request your data in JSON format, which works in every language.",
    }),

  txt_without_data: (file_name: string) =>
    new File_Error({
      title: `There is no data in “${file_name}”`,
      advice: "TikTok had nothing to put in this file. Choose the whole ZIP you got from TikTok instead.",
    }),

  txt_without_story: (file_name: string) =>
    new File_Error({
      title: `“${file_name}” alone isn't enough for a Wrapped`,
      advice: "Choose the whole ZIP you got from TikTok, or at least “Watch History.txt” from inside it.",
    }),

  two_accounts: () =>
    new File_Error({
      title: "These files are from different accounts",
      advice: "Choose files of one TikTok account at a time.",
    }),

  invalid_json: (error: unknown) =>
    new File_Error({
      title: "This JSON file is damaged or incomplete",
      advice: `The download may have stopped early. ${DOWNLOAD_AGAIN}`,
      details: get_error_text(error),
    }),

  other_json: () => new File_Error({ title: "This isn't a TikTok data export", advice: CHOOSE_EXPORT }),
};

/** With several files, the title says which one is meant. */
export function name_file_in_error(error: unknown, file_name: string) {
  if (!(error instanceof File_Error)) return error;
  return new File_Error({ ...error.load_error, title: `“${file_name}”: ${error.load_error.title}` });
}

const UNEXPECTED_ERRORS = {
  file: { title: "We couldn't read that file", advice: CHOOSE_EXPORT },
  demo: { title: "The demo couldn't be loaded", advice: "Try it again, or upload your own data." },
};

export function describe_load_error(error: unknown, source: keyof typeof UNEXPECTED_ERRORS = "file"): Load_Error {
  if (error instanceof File_Error) return error.load_error;

  const details = get_error_text(error);
  if (!is_connection_error(error)) return { ...UNEXPECTED_ERRORS[source], details };
  return {
    title: "The connection failed",
    advice: `A part of TTWrapped still had to load${source === "file" ? ". There is nothing wrong with your file" : ""}. Check your connection, then try again. If you are online, reload the page first.`,
    details,
  };
}

/** Whether code that is loaded on demand couldn't be loaded. A later `import()` of the same code tries again. */
export function is_connection_error(error: unknown): boolean {
  return error instanceof Error && error.name === "ChunkLoadError";
}

function get_error_text(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

import { t } from "@/i18n/texts";
import { get_tiktok_names } from "@/lib/tiktok_names";

/** Why a file or the demo couldn't be loaded: what is wrong, what to do about it, and the error behind it, if any. */
export type Load_Error = { title: string; advice: string; details?: string };

/** An error whose cause is known well enough to say what to do about it. */
export class File_Error extends Error {
  constructor(readonly load_error: Load_Error) {
    super(load_error.title);
    this.name = "File_Error";
  }
}

export const file_errors = {
  empty: () => new File_Error({ title: t("page.error_empty"), advice: t("page.error_download_again") }),

  web_page: () =>
    new File_Error({
      title: t("page.error_web_page"),
      advice: t("page.error_web_page_advice", get_tiktok_names(t)),
    }),

  pdf: () => new File_Error({ title: t("page.error_pdf"), advice: get_export_advice() }),

  other_type: (extension: string | null) =>
    new File_Error({
      title: extension ? t("page.error_extension", { extension: `.${extension}` }) : t("page.error_other_type"),
      advice: get_export_advice(),
    }),

  unopened: (error: unknown, what: "file" | "folder" = "file") =>
    new File_Error({
      title: t(`page.error_unopened_${what}`),
      advice: t(`page.error_unopened_${what}_advice`),
      details: get_error_text(error),
    }),

  unreadable_zip: (error: unknown) =>
    new File_Error({
      title: t("page.error_unreadable_zip"),
      advice: t("page.error_unreadable_zip_advice"),
      details: get_error_text(error),
    }),

  folder_without_data: () =>
    new File_Error({
      title: t("page.error_empty_folder"),
      advice: t("page.error_empty_folder_advice", get_tiktok_names(t)),
    }),

  zip_in_zip: (file_name: string) =>
    new File_Error({
      title: t("page.error_zip_in_zip"),
      advice: t("page.error_zip_in_zip_advice", { file_name }),
    }),

  zip_without_data: () =>
    new File_Error({
      title: t("page.error_other_zip"),
      advice: t("page.error_other_zip_advice", get_tiktok_names(t)),
    }),

  unknown_language: () =>
    new File_Error({ title: t("page.error_txt_language"), advice: t("page.error_txt_language_advice") }),

  unknown_txt: () => new File_Error({ title: t("page.error_unknown_txt"), advice: t("page.error_unknown_txt_advice") }),

  txt_without_data: (file_name: string) =>
    new File_Error({ title: t("page.error_empty_txt", { file_name }), advice: t("page.error_empty_txt_advice") }),

  txt_without_story: (file_name: string) =>
    new File_Error({
      title: t("page.error_txt_too_little", { file_name }),
      advice: t("page.error_txt_too_little_advice"),
    }),

  two_accounts: () =>
    new File_Error({ title: t("page.error_two_accounts"), advice: t("page.error_two_accounts_advice") }),

  invalid_json: (error: unknown) =>
    new File_Error({
      title: t("page.error_damaged_json"),
      advice: t("page.error_download_again"),
      details: get_error_text(error),
    }),

  other_json: () => new File_Error({ title: t("page.error_other_json"), advice: get_export_advice() }),
};

/** With several files, the title says which one is meant. */
export function name_file_in_error(error: unknown, file_name: string) {
  if (!(error instanceof File_Error)) return error;
  const title = t("page.error_in_file", { file_name, problem: error.load_error.title });
  return new File_Error({ ...error.load_error, title });
}

export function describe_load_error(error: unknown, source: "file" | "demo" = "file"): Load_Error {
  if (error instanceof File_Error) return error.load_error;

  const details = get_error_text(error);
  if (is_connection_error(error)) {
    return { title: t("page.error_connection"), advice: t(`page.error_connection_${source}_advice`), details };
  }
  return source === "file"
    ? { title: t("page.error_unexpected"), advice: get_export_advice(), details }
    : { title: t("page.error_demo"), advice: t("page.error_demo_advice"), details };
}

/** Whether code that is loaded on demand couldn't be loaded. A later `import()` of the same code tries again. */
export function is_connection_error(error: unknown): boolean {
  return error instanceof Error && error.name === "ChunkLoadError";
}

function get_error_text(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function get_export_advice() {
  return t("page.error_choose_export", get_tiktok_names(t));
}

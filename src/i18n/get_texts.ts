import "server-only";
import { create_translator } from "./create_translator";
import { Language } from "./languages";
import { Messages } from "./messages";

/** For server components and metadata. */
export async function get_texts(language: Language) {
  const [page, long] = await Promise.all([get_page_messages(language), read_file(language, "long")]);
  return create_translator<"page" | "long">(language, { page, long });
}

export function get_page_messages(language: Language) {
  return read_file(language, "page");
}

async function read_file<File extends "page" | "long">(language: Language, file: File) {
  return ((await import(`@/messages/${language}/${file}.json`)) as { default: Messages[File] }).default;
}

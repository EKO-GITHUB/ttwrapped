import { notFound } from "next/navigation";
import { Language, is_language } from "./languages";

export type Language_Props = { params: Promise<{ language: string }> };

export async function read_language({ params }: Language_Props): Promise<Language> {
  const { language } = await params;
  return is_language(language) && language !== "en" ? language : notFound();
}

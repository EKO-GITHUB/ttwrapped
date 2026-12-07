import { ReactNode } from "react";
import Site_Document from "@/components/layout/Site_Document";
import { Language_Props, read_language } from "@/i18n/language_params";
import { LANGUAGE_CODES } from "@/i18n/languages";

export { SITE_METADATA as metadata } from "@/lib/page_metadata";

export const dynamicParams = false;

/** English is at "/". */
export function generateStaticParams() {
  return LANGUAGE_CODES.filter((language) => language !== "en").map((language) => ({ language }));
}

export default async function Translated_Layout({ children, ...props }: Language_Props & { children: ReactNode }) {
  return <Site_Document language={await read_language(props)}>{children}</Site_Document>;
}

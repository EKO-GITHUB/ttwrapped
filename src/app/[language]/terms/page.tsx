import Terms_Page from "@/components/pages/Terms_Page";
import { Language_Props, read_language } from "@/i18n/language_params";
import { page_metadata } from "@/lib/page_metadata";

export const generateMetadata = async (props: Language_Props) => page_metadata(await read_language(props), "terms");

export default async function Translated_Terms(props: Language_Props) {
  return <Terms_Page language={await read_language(props)} />;
}

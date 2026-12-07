import Impressum_Page from "@/components/pages/Impressum_Page";
import { Language_Props, read_language } from "@/i18n/language_params";
import { page_metadata } from "@/lib/page_metadata";

export const generateMetadata = async (props: Language_Props) => page_metadata(await read_language(props), "impressum");

export default async function Translated_Impressum(props: Language_Props) {
  return <Impressum_Page language={await read_language(props)} />;
}

import Home_Page from "@/components/pages/Home_Page";
import { Language_Props, read_language } from "@/i18n/language_params";
import { page_metadata } from "@/lib/page_metadata";

export const generateMetadata = async (props: Language_Props) => page_metadata(await read_language(props), "home");

export default async function Translated_Home(props: Language_Props) {
  return <Home_Page language={await read_language(props)} />;
}

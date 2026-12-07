import Impressum_Page from "@/components/pages/Impressum_Page";
import { page_metadata } from "@/lib/page_metadata";

export const generateMetadata = () => page_metadata("en", "impressum");

export default function English_Impressum() {
  return <Impressum_Page language="en" />;
}

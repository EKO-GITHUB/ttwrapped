import Terms_Page from "@/components/pages/Terms_Page";
import { page_metadata } from "@/lib/page_metadata";

export const generateMetadata = () => page_metadata("en", "terms");

export default function English_Terms() {
  return <Terms_Page language="en" />;
}

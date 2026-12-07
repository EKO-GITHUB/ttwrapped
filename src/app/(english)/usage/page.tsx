import Usage_Page from "@/components/pages/Usage_Page";
import { page_metadata } from "@/lib/page_metadata";

export const generateMetadata = () => page_metadata("en", "usage");

export default function English_Usage() {
  return <Usage_Page language="en" />;
}

import Home_Page from "@/components/pages/Home_Page";
import { page_metadata } from "@/lib/page_metadata";

export const generateMetadata = () => page_metadata("en", "home");

export default function English_Home() {
  return <Home_Page language="en" />;
}

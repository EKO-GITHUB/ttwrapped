import { ReactNode } from "react";
import Site_Document from "@/components/layout/Site_Document";

export { SITE_METADATA as metadata } from "@/lib/page_metadata";

export default function English_Layout({ children }: { children: ReactNode }) {
  return <Site_Document language="en">{children}</Site_Document>;
}

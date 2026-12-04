import TTWrapped from "@/app/home/TTWrapped";
import Footer from "@/components/layout/Footer";
import { HOME_DESCRIPTION, HOME_TITLE, page_metadata } from "@/lib/page_metadata";

export const metadata = page_metadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/" });

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-br">
      <div className={"grow"}>
        <TTWrapped />
      </div>
      <Footer />
    </main>
  );
}

import TTWrapped from "@/app/home/TTWrapped";
import { Disclaimer } from "@/app/home/sections/Disclaimer";
import Open_Source_Section from "@/app/home/sections/Open_Source_Section";
import Privacy_Section from "@/app/home/sections/Privacy_Section";
import { Seo_Info_Section } from "@/app/home/sections/Seo_Info_Section";
import { Language } from "@/i18n/languages";

export default function Home_Page({ language }: { language: Language }) {
  return (
    <main className="flex grow flex-col">
      <TTWrapped
        info_cards={
          <>
            <Privacy_Section language={language} />
            <Open_Source_Section language={language} />
          </>
        }
        about={
          <>
            <Seo_Info_Section language={language} />
            <Disclaimer language={language} />
          </>
        }
      />
    </main>
  );
}

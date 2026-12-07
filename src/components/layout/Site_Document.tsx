import { ReactNode } from "react";
import "@/app/globals.css";
import Footer from "@/components/layout/Footer";
import Language_Bar from "@/components/layout/Language_Bar";
import Site_Analytics from "@/components/layout/Site_Analytics";
import Site_Nav from "@/components/layout/Site_Nav";
import { Texts_Provider } from "@/i18n/Texts_Provider";
import { get_page_messages, get_texts } from "@/i18n/get_texts";
import { LANGUAGES, LANGUAGE_CODES, Language } from "@/i18n/languages";
import { get_font_class } from "@/lib/fonts";
import { SITE_URL } from "@/lib/site_url";
import { cn } from "@/lib/utils";

export default async function Site_Document({ language, children }: { language: Language; children: ReactNode }) {
  const page = await get_page_messages(language);
  const invitations = await Promise.all(
    LANGUAGE_CODES.map(async (code) => [code, (await get_texts(code)).t("page.language_invitation")] as const),
  );

  return (
    <html
      lang={language}
      dir={LANGUAGES[language].direction}
      className={cn(get_font_class(language), "scheme-light")}
    >
      <body className="flex min-h-dvh flex-col font-sans">
        <meta
          property="og:logo"
          content={`${SITE_URL}/logo.png`}
        />
        <Texts_Provider
          language={language}
          messages={{ page }}
        >
          <Language_Bar invitations={Object.fromEntries(invitations)} />
          <Site_Nav />
          {children}
          <Footer language={language} />
          <Site_Analytics />
        </Texts_Provider>
      </body>
    </html>
  );
}

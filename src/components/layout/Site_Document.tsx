import { ReactNode } from "react";
import "@/app/globals.css";
import Footer from "@/components/layout/Footer";
import { Landing_Page } from "@/components/layout/Landing_Page";
import Language_Bar from "@/components/layout/Language_Bar";
import Site_Analytics from "@/components/layout/Site_Analytics";
import Site_Nav from "@/components/layout/Site_Nav";
import { Texts_Provider } from "@/i18n/Texts_Provider";
import { get_page_messages, get_texts } from "@/i18n/get_texts";
import { LANGUAGES, LANGUAGE_CODES, Language } from "@/i18n/languages";
import { get_ad_units, supports_ads } from "@/lib/adsense";
import { get_font_class } from "@/lib/fonts";
import { SITE_URL } from "@/lib/site_url";
import { cn } from "@/lib/utils";

export default async function Site_Document({ language, children }: { language: Language; children: ReactNode }) {
  const page = await get_page_messages(language);
  const invitations = await Promise.all(
    LANGUAGE_CODES.map(async (code) => [code, (await get_texts(code)).t("page.language_invitation")] as const),
  );
  const units = supports_ads(language) ? get_ad_units(process.env) : null;
  const content = (
    <>
      <Language_Bar invitations={Object.fromEntries(invitations)} />
      <Site_Nav />
      {children}
      <Footer language={language} />
      <Site_Analytics />
    </>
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
          messages={{ page: units ? { ...page, upload_promise: page.private_analysis } : page }}
        >
          {units ? (
            <Landing_Page
              units={units}
              language={language}
            >
              {content}
            </Landing_Page>
          ) : (
            content
          )}
        </Texts_Provider>
      </body>
    </html>
  );
}

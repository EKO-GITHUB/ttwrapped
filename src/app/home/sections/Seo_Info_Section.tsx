import Ad_Privacy from "@/components/layout/Ad_Privacy";
import { get_texts } from "@/i18n/get_texts";
import { LANGUAGE_CODES, Language } from "@/i18n/languages";
import { STAT_SLIDE_SOURCES } from "@/stores/slide_sources";
import { CHARACTERS } from "@/stores/story/characters";
import Info_Topic from "./Info_Topic";

const SLIDE_COUNT = STAT_SLIDE_SOURCES.length + 1; // the cover

export async function Seo_Info_Section({ language }: { language: Language }) {
  const { t } = await get_texts(language);

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="text-xl font-semibold text-foreground">{t("long.about_title")}</h2>

      <div className="mt-4 space-y-6">
        <Info_Topic>
          <p>{t("long.about_story")}</p>
          <p>{t("long.about_dashboard")}</p>
        </Info_Topic>

        <Info_Topic title={t("long.about_features_title")}>
          <p>
            {t("long.about_features_text", {
              slides: SLIDE_COUNT,
              animals: Object.keys(CHARACTERS).length,
              languages: LANGUAGE_CODES.length,
            })}
          </p>
        </Info_Topic>

        <Info_Topic title={t("long.about_privacy_title")}>
          <p>{t("long.about_privacy_text")}</p>
          <Ad_Privacy language={language} />
          {process.env.FEEDBACK_MODE !== "off" && <p>{t("page.feedback_privacy")}</p>}
        </Info_Topic>

        <Info_Topic title={t("long.about_how_title")}>
          <p>{t("long.about_how_text")}</p>
        </Info_Topic>
      </div>
    </section>
  );
}

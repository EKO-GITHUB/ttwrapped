import Ad_Privacy from "@/components/layout/Ad_Privacy";
import Prose_Page, { type Prose_Section, email_link, link_to, strong } from "@/components/layout/Prose_Page";
import { Translator } from "@/i18n/create_translator";
import { get_texts } from "@/i18n/get_texts";
import { LANGUAGES, Language, localize_path } from "@/i18n/languages";
import { MIN_PEOPLE } from "@/lib/habit_counts/scales";
import { EMAIL } from "@/lib/operator";
import { WORD_LIST_URL } from "@/lib/schema_report/report_constants";

const REPOSITORY_URL = "https://github.com/EKO-GITHUB/ttwrapped";
const ISSUES_URL = "https://github.com/EKO-GITHUB/ttwrapped/issues";
const LAST_UPDATED = new Date("2026-12-01T00:00:00Z");

export default async function Terms_Page({ language }: { language: Language }) {
  const texts = await get_texts(language);
  const date_format = new Intl.DateTimeFormat(LANGUAGES[language].locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <Prose_Page
      language={language}
      path="/terms"
      title={texts.t("long.terms_title")}
      lead={
        <p className="text-sm text-muted-foreground">
          {texts.t("long.terms_updated", { date: date_format.format(LAST_UPDATED) })}
        </p>
      }
      sections={get_sections(texts)}
    />
  );
}

function get_sections({ t, t_rich, language }: Translator<"page" | "long">): Prose_Section[] {
  return [
    {
      id: "section-1",
      title: t("long.terms_acceptance_title"),
      content: <p>{t("long.terms_acceptance_text")}</p>,
    },
    {
      id: "section-2",
      title: t("long.terms_service_title"),
      content: <p>{t_rich("long.terms_service_text", { section_link: link_to("#section-4") })}</p>,
    },
    {
      id: "section-3",
      title: t("long.terms_duties_title"),
      content: (
        <>
          <p>{t("long.terms_duties_lead")}</p>
          <ul className="list-disc space-y-2 ps-6">
            <li>{t("long.terms_duties_official_export")}</li>
            <li>{t("long.terms_duties_right_to_data")}</li>
            <li>{t("long.terms_duties_laws")}</li>
            <li>{t("long.terms_duties_misuse")}</li>
          </ul>
        </>
      ),
    },
    {
      id: "section-4",
      title: t("long.terms_privacy_title"),
      content: (
        <>
          <p>{t("long.terms_privacy_intro")}</p>
          <p>{t_rich("long.terms_privacy_images", { strong })}</p>
          <p>{t_rich("long.terms_privacy_pictures", { strong })}</p>
          <p>{t_rich("long.terms_privacy_friend_links", { strong })}</p>
          <p>
            {t_rich("long.terms_privacy_reports", {
              strong,
              word_list_link: link_to(WORD_LIST_URL),
              issues_link: link_to(ISSUES_URL),
            })}
          </p>
          <p>{t_rich("long.terms_privacy_habits", { strong, people: MIN_PEOPLE })}</p>
          {process.env.FEEDBACK_MODE !== "off" && <p>{t("page.feedback_privacy")}</p>}
          {process.env.FEEDBACK_MODE !== "off" && <p>{t("page.feedback_image_privacy")}</p>}
          <p>{t_rich("long.terms_privacy_analytics", { strong })}</p>
          <Ad_Privacy language={language} />
          <p>
            {t_rich("long.terms_privacy_contact", {
              privacy_link: link_to(localize_path(language, "/#privacy")),
              email_link,
              email: EMAIL,
            })}
          </p>
        </>
      ),
    },
    {
      id: "section-5",
      title: t("long.terms_property_title"),
      content: <p>{t("long.terms_property_text")}</p>,
    },
    {
      id: "section-6",
      title: t("long.terms_warranties_title"),
      content: <p>{t("long.terms_warranties_text")}</p>,
    },
    {
      id: "section-7",
      title: t("long.terms_liability_title"),
      content: <p>{t("long.terms_liability_text")}</p>,
    },
    {
      id: "section-8",
      title: t("long.terms_third_parties_title"),
      content: <p>{t("long.terms_third_parties_text")}</p>,
    },
    {
      id: "section-9",
      title: t("long.terms_changes_title"),
      content: <p>{t("long.terms_changes_text")}</p>,
    },
    {
      id: "section-10",
      title: t("long.terms_contact_title"),
      content: (
        <p>
          {t_rich("long.terms_contact_text", {
            email_link,
            email: EMAIL,
            repository_link: link_to(REPOSITORY_URL),
          })}
        </p>
      ),
    },
  ];
}

import { Info } from "lucide-react";
import Ad_Privacy from "@/components/layout/Ad_Privacy";
import Prose_Page, { type Prose_Section, link_to, strong } from "@/components/layout/Prose_Page";
import { Translator } from "@/i18n/create_translator";
import { get_texts } from "@/i18n/get_texts";
import { Language, localize_path } from "@/i18n/languages";

const ISSUES_URL = "https://github.com/EKO-GITHUB/ttwrapped/issues";

export default async function Usage_Page({ language }: { language: Language }) {
  const texts = await get_texts(language);

  return (
    <Prose_Page
      language={language}
      path="/usage"
      title={texts.t("long.usage_title")}
      lead={<p className="text-lg">{texts.t("long.usage_intro")}</p>}
      sections={get_sections(texts)}
    />
  );
}

function get_sections({ t, t_rich, language }: Translator<"page" | "long">): Prose_Section[] {
  return [
    {
      id: "supported-file-formats",
      title: t("long.usage_formats_title"),
      content: (
        <>
          <div
            role="note"
            className="flex gap-3 rounded-lg border border-border bg-muted/50 p-4 text-foreground"
          >
            <Info
              aria-hidden
              className="mt-1 size-5 shrink-0 text-primary"
            />
            <p>{t_rich("long.usage_formats_choose_json", { strong })}</p>
          </div>
          <p>{t("long.usage_formats_lead")}</p>
          <ul className="list-disc space-y-2 ps-6">
            <li>{t_rich("long.usage_formats_zip", { strong, extension: ".zip" })}</li>
            <li>{t_rich("long.usage_formats_json", { strong, extension: ".json" })}</li>
            <li>{t_rich("long.usage_formats_txt", { strong, extension: ".txt", file_name: "Watch History.txt" })}</li>
            <li>{t_rich("long.usage_formats_several", { strong })}</li>
          </ul>
        </>
      ),
    },
    {
      id: "acceptable-use",
      title: t("long.usage_acceptable_title"),
      content: (
        <>
          <p>{t("long.usage_acceptable_lead")}</p>
          <ul className="list-disc space-y-2 ps-6">
            <li>{t("long.usage_acceptable_own_data")}</li>
            <li>{t("long.usage_acceptable_purpose")}</li>
            <li>{t("long.usage_acceptable_privacy")}</li>
            <li>{t("long.usage_acceptable_harm")}</li>
          </ul>
        </>
      ),
    },
    {
      id: "sharing-your-results",
      title: t("long.usage_sharing_title"),
      content: (
        <>
          <p>{t("long.usage_sharing_intro")}</p>
          <ul className="list-disc space-y-2 ps-6">
            <li>{t("long.usage_sharing_never_shown")}</li>
            <li>{t("long.usage_sharing_habits")}</li>
            <li>{t("long.usage_sharing_in_browser")}</li>
            <li>{t("long.usage_sharing_friend_link")}</li>
          </ul>
        </>
      ),
    },
    {
      id: "understanding-your-data",
      title: t("long.usage_data_title"),
      content: (
        <>
          <p>{t("long.usage_data_intro")}</p>
          <ul className="list-disc space-y-2 ps-6">
            <li>{t("long.usage_data_estimates")}</li>
            <li>{t("long.usage_data_period")}</li>
            <li>{t("long.usage_data_unknown_videos")}</li>
            <li>{t("long.usage_data_incomplete")}</li>
            <li>{t("long.usage_data_interactions")}</li>
            <li>{t("long.usage_data_for_fun")}</li>
          </ul>
        </>
      ),
    },
    {
      id: "prohibited-activities",
      title: t("long.usage_prohibited_title"),
      content: (
        <>
          <p>{t("long.usage_prohibited_lead")}</p>
          <ul className="list-disc space-y-2 ps-6">
            <li>{t("long.usage_prohibited_others_data")}</li>
            <li>{t("long.usage_prohibited_illegal")}</li>
            <li>{t("long.usage_prohibited_attacks")}</li>
            <li>{t("long.usage_prohibited_automated")}</li>
            <li>{t("long.usage_prohibited_affiliation")}</li>
          </ul>
        </>
      ),
    },
    {
      id: "troubleshooting",
      title: t("long.usage_troubleshooting_title"),
      content: (
        <>
          <p>{t("long.usage_troubleshooting_lead")}</p>
          <ul className="list-disc space-y-2 ps-6">
            <li>{t_rich("long.usage_troubleshooting_file", { strong })}</li>
            <li>{t_rich("long.usage_troubleshooting_connection", { strong })}</li>
            <li>{t_rich("long.usage_troubleshooting_missing_data", { strong })}</li>
            <li>{t_rich("long.usage_troubleshooting_errors", { strong })}</li>
            <li>{t_rich("long.usage_troubleshooting_format", { strong })}</li>
            <li>{t_rich("long.usage_troubleshooting_other", { strong, issues_link: link_to(ISSUES_URL) })}</li>
          </ul>
        </>
      ),
    },
    {
      id: "privacy-and-analytics",
      title: t("long.usage_privacy_title"),
      content: (
        <>
          <p>{t_rich("long.usage_privacy_text", { privacy_link: link_to(localize_path(language, "/#privacy")) })}</p>
          <Ad_Privacy language={language} />
          {process.env.FEEDBACK_MODE !== "off" && <p>{t("page.feedback_privacy")}</p>}
        </>
      ),
    },
    {
      id: "questions",
      title: t("long.usage_questions_title"),
      content: <p>{t_rich("long.usage_questions_text", { issues_link: link_to(ISSUES_URL) })}</p>,
    },
  ];
}

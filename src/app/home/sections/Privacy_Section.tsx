import { Check, Lock } from "lucide-react";
import React from "react";
import Ad_Privacy from "@/components/layout/Ad_Privacy";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import Operator_Address from "@/components/layout/Operator_Address";
import { Translation_Note, email_link } from "@/components/layout/Prose_Page";
import { get_texts } from "@/i18n/get_texts";
import { Language } from "@/i18n/languages";
import { get_ad_units } from "@/lib/adsense";
import { MIN_PEOPLE } from "@/lib/habit_counts/scales";
import { EMAIL, OPERATOR } from "@/lib/operator";
import { WORD_LIST_URL } from "@/lib/schema_report/report_constants";
import Info_Topic from "./Info_Topic";

export default async function Privacy_Section({ language }: { language: Language }) {
  const { t, t_rich } = await get_texts(language);

  return (
    <Data_Section_Card
      value="privacy"
      id="privacy"
      icon={<Lock className="h-6 w-6" />}
      title={t("long.privacy_title")}
      description={t("long.privacy_description")}
    >
      <div className="space-y-6">
        <Info_Topic>
          <Translation_Note
            language={language}
            english_path="/#privacy"
          />

          <ul className="grid gap-2 text-foreground">
            <Summary_Item>{t("long.privacy_summary_in_browser")}</Summary_Item>
            <Summary_Item>{t("long.privacy_summary_never_uploaded")}</Summary_Item>
            <Summary_Item>
              {get_ad_units(process.env) ? t("page.private_analysis") : t("long.privacy_summary_check")}
            </Summary_Item>
            <Summary_Item>{t("long.privacy_summary_choices")}</Summary_Item>
          </ul>

          <p>
            {t("long.privacy_intro", {
              reports_title: t("long.privacy_reports_title"),
              habits_title: t("long.privacy_habits_title"),
            })}
          </p>
        </Info_Topic>

        <Info_Topic title={t("long.privacy_accounts_title")}>
          <p>{t("long.privacy_accounts_text")}</p>
        </Info_Topic>

        <Info_Topic title={t("long.privacy_never_shared_title")}>
          <p>{t("long.privacy_never_shared_text")}</p>
        </Info_Topic>

        <Info_Topic title={t("long.privacy_reports_title")}>
          <p>
            {t_rich("long.privacy_reports_text", {
              word_list_link: (children) => (
                <a
                  href={WORD_LIST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {children}
                  <span className="sr-only"> {t("page.opens_in_new_tab")}</span>
                </a>
              ),
            })}
          </p>
        </Info_Topic>

        <Info_Topic title={t("long.privacy_habits_title")}>
          <p>{t("long.privacy_habits_text", { people: MIN_PEOPLE })}</p>
        </Info_Topic>

        <Info_Topic title={t("long.privacy_open_source_title")}>
          <p>{t("long.privacy_open_source_text")}</p>
        </Info_Topic>

        <Info_Topic title={t("long.privacy_analytics_title")}>
          <p>{t("long.privacy_analytics_text")}</p>
          <Ad_Privacy language={language} />
        </Info_Topic>

        <Info_Topic title={t("long.privacy_visits_title")}>
          <p>{t("long.privacy_visits_text")}</p>
          {process.env.FEEDBACK_MODE !== "off" && (
            <>
              <p>{t("page.feedback_privacy")}</p>
              <p>{t("page.feedback_image_privacy")}</p>
              <p>{t("long.privacy_feedback")}</p>
              {process.env.FEEDBACK_MODE === "live" && process.env.FEEDBACK_RELAY_EMAIL?.trim() && (
                <p>{t("long.privacy_feedback_relay")}</p>
              )}
            </>
          )}
          <p>{t("long.privacy_visits_basis")}</p>
          <p>{t("long.privacy_visits_transfer")}</p>
        </Info_Topic>

        <Info_Topic title={t("page.languages")}>
          <p>{t("long.privacy_language_text")}</p>
        </Info_Topic>

        <Info_Topic title={t("long.privacy_operator_title")}>
          <p>{t_rich("long.privacy_operator_text", { name: OPERATOR, email_link, email: EMAIL })}</p>
          <Operator_Address language={language} />
        </Info_Topic>

        <Info_Topic title={t("long.privacy_contact_title")}>
          <p>{t_rich("long.privacy_contact_text", { email_link, email: EMAIL })}</p>
        </Info_Topic>

        <Info_Topic>
          <p className="text-sm italic rtl:not-italic">{t("long.privacy_closing")}</p>
        </Info_Topic>
      </div>
    </Data_Section_Card>
  );
}

function Summary_Item({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <Check
        aria-hidden
        className="mt-1.5 size-4 shrink-0 text-success"
      />
      <span>{children}</span>
    </li>
  );
}

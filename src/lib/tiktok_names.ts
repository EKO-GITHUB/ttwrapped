import type { Translator } from "@/i18n/create_translator";

/** What the TikTok app calls its pages and buttons, for the messages that tell people where to tap. */
export function get_tiktok_names(t: Translator<"page">["t"]) {
  return {
    profile: t("page.tiktok_profile"),
    settings: t("page.tiktok_settings"),
    account: t("page.tiktok_account"),
    download_page: t("page.tiktok_download_page"),
    request_button: t("page.tiktok_request_button"),
    download_button: t("page.tiktok_download_button"),
  };
}

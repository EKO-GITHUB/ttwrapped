import type { Translator } from "@/i18n/create_translator";

type Page_Text = Translator<"page">["t"];

/** Stands for the icon with three lines in the TikTok app, which has no name there. */
export const MENU_ICON = "☰";

/** What the TikTok app calls its pages and buttons, for the messages that tell people where to tap. */
export function get_tiktok_names(t: Page_Text) {
  return {
    profile: t("page.tiktok_profile"),
    settings: t("page.tiktok_settings"),
    account: t("page.tiktok_account"),
    download_page: t("page.tiktok_download_page"),
    request_button: t("page.tiktok_request_button"),
    download_button: t("page.tiktok_download_button"),
  };
}

/** What to tap in the TikTok app, one after another: to the page where people request their file, or on to the finished file. */
export function list_tiktok_taps(t: Page_Text, goal: "request" | "file") {
  const { profile, settings, account, download_page, download_button } = get_tiktok_names(t);
  const taps = [profile, MENU_ICON, settings, account, download_page];
  return goal === "file" ? [...taps, download_button] : taps;
}

import { t } from "@/i18n/texts";
import { get_given_text } from "@/lib/given_text";
import { APP_NAMES, find_outside_way, is_app } from "@/stores/share_ways";

/** "Video · WhatsApp". What isn't known stays in TikTok's words. */
export function describe_share({ SharedContent, Method }: { SharedContent: string; Method: string }) {
  const parts = [describe_content(get_given_text(SharedContent)), describe_method(get_given_text(Method))];
  return parts.filter(Boolean).join(" · ") || t("activity.shares_table_no_details");
}

function describe_content(content: string) {
  switch (content.toLowerCase().replace(/^share_/, "")) {
    case "video":
      return t("shared.video_header");
    case "profile":
      return t("account.profile_title");
    case "live":
      return t("account.live_title");
    default:
      return content;
  }
}

function describe_method(method: string) {
  const way = find_outside_way(method);
  if (way && is_app(way)) return APP_NAMES[way];
  if (way) return t(`activity.shares_by_${way}`);
  if (/^chat(_|$)/i.test(method)) return t("activity.shares_by_chat");
  return /^more$/i.test(method) ? t("activity.shares_by_other") : method;
}

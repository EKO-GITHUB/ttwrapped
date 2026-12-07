import { usePathname } from "next/navigation";
import { useTexts } from "@/i18n/Texts_Provider";
import { Language, localize_path } from "@/i18n/languages";
import { create_friend_hash } from "@/stores/story/friend_numbers";
import { has_results, useData_store } from "@/stores/useData_store";

/**
 * The address of the open page in another language, with the numbers of a friend's link. null while results are open:
 * another language is another page, and the file would have to be opened again.
 */
export function useLanguage_Link(): ((language: Language) => string) | null {
  const { language: current } = useTexts();
  const pathname = usePathname();
  const friend = useData_store((state) => state.friend);
  const is_in_use = useData_store((state) => has_results(state) || state.view_state !== "upload" || state.is_loading);
  if (is_in_use) return null;

  const path = current === "en" ? pathname : pathname.slice(current.length + 1) || "/";
  return (language) => localize_path(language, path) + (friend ? create_friend_hash(friend) : "");
}

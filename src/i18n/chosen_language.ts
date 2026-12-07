import { Language, find_language, is_language } from "./languages";

const COOKIE = "language";
const YEAR_IN_SECONDS = 365 * 24 * 60 * 60;

/** Only for a language somebody picked in the list, which says so. */
export function remember_language(language: Language) {
  document.cookie = `${COOKIE}=${language}; Path=/; Max-Age=${YEAR_IN_SECONDS}; SameSite=Lax`;
}

/** The language somebody picked before, or else the best one for their browser. null when the site has none of them. */
export function find_wanted_language(cookies: string, browser_languages: readonly string[]): Language | null {
  return read_chosen_language(cookies) ?? find_language(browser_languages);
}

function read_chosen_language(cookies: string): Language | null {
  const cookie = cookies.split("; ").find((one) => one.startsWith(`${COOKIE}=`));
  const language = cookie?.slice(COOKIE.length + 1) ?? "";
  return is_language(language) ? language : null;
}

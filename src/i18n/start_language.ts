import { find_wanted_language } from "./chosen_language";
import { Language } from "./languages";

/**
 * The language for somebody who comes to "/" from elsewhere: the one they picked before, else one of their browser's, else
 * English. Whoever follows a link on the site to the English page gets that one. So do search engines and the previews of
 * messengers, which don't say that they open a document.
 */
export function find_start_language(headers: Headers): Language {
  const is_visitor = headers.get("sec-fetch-dest") === "document" && headers.get("sec-fetch-site") !== "same-origin";
  if (!is_visitor) return "en";
  return find_wanted_language(headers.get("cookie") ?? "", list_accepted(headers.get("accept-language") ?? "")) ?? "en";
}

/** "de-AT,de;q=0.9,en;q=0.8" as ["de-AT", "de", "en"]: the higher "q", the better, and 0 means never. */
function list_accepted(header: string): string[] {
  return header
    .split(",")
    .map((entry) => {
      const [tag = "", ...options] = entry.split(";").map((piece) => piece.trim());
      const weight = options.find((option) => /^q=/i.test(option))?.slice(2) ?? "1";
      return { tag, weight: Number(weight) };
    })
    .filter(({ tag, weight }) => tag !== "" && weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .map(({ tag }) => tag);
}

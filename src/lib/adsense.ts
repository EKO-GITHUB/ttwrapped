import { Language, localize_path } from "@/i18n/languages";
import { SITE_URL } from "@/lib/site_url";

export type Ad_Unit = { client: string; slot: string };

export function get_publisher(env: NodeJS.ProcessEnv) {
  const publisher = env.ADSENSE_PUBLISHER_ID?.trim();
  return env.VERCEL_ENV === "production" && publisher && /^pub-\d{16}$/.test(publisher) ? publisher : null;
}

export function get_ad_unit(env: NodeJS.ProcessEnv): Ad_Unit | null {
  const publisher = get_publisher(env);
  const slot = env.ADSENSE_SLOT_ID?.trim();
  if (!publisher || env.ADSENSE_ENABLED !== "1" || !slot || !/^\d{10}$/.test(slot)) return null;
  return { client: `ca-${publisher}`, slot };
}

export function supports_ads(language: Language) {
  return language !== "ha" && language !== "sw";
}

/** Never load third-party code on an incoming comparison, demo, privacy link or private entry. */
export function is_public_entry(address: Location | URL, language: Language) {
  return (
    supports_ads(language) &&
    address.origin === SITE_URL &&
    address.pathname === localize_path(language, "/") &&
    !address.search &&
    !address.hash
  );
}

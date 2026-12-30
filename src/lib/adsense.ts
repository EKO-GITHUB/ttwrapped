import { Language, localize_path } from "@/i18n/languages";
import { SITE_URL } from "@/lib/site_url";

export type Ad_Shape = "banner" | "rectangle";

/** Each ad has a unit of its own, so that AdSense reports them apart. */
export type Ad_Units = { client: string; slots: Record<Ad_Shape, string> };

export type Consent_Window = {
  googlefc?: {
    callbackQueue?: { CONSENT_API_READY: () => void }[];
    showRevocationMessage?: () => void;
  };
  __tcfapi?: (
    command: "addEventListener",
    version: number,
    listener: (data: { gdprApplies?: boolean } | null, did_work: boolean) => void,
  ) => void;
};

export function get_publisher(env: NodeJS.ProcessEnv) {
  const publisher = env.ADSENSE_PUBLISHER_ID?.trim();
  return env.VERCEL_ENV === "production" && publisher && /^pub-\d{16}$/.test(publisher) ? publisher : null;
}

export function get_ad_units(env: NodeJS.ProcessEnv): Ad_Units | null {
  const publisher = get_publisher(env);
  const banner = read_slot(env.ADSENSE_SLOT_ID);
  const rectangle = read_slot(env.ADSENSE_RECTANGLE_SLOT_ID);
  if (!publisher || env.ADSENSE_ENABLED !== "1" || !banner || !rectangle) return null;
  return { client: `ca-${publisher}`, slots: { banner, rectangle } };
}

function read_slot(value: string | undefined) {
  const slot = value?.trim();
  return slot && /^\d{10}$/.test(slot) ? slot : null;
}

export function supports_ads(language: Language) {
  return language !== "ha" && language !== "sw";
}

/**
 * Tells whether the visitor has a consent to change. Google defines `showRevocationMessage` only after it runs the callback,
 * so whether it is there says nothing yet.
 */
export function watch_consent(browser: Consent_Window, handle_change: (has_consent_choice: boolean) => void) {
  browser.googlefc ??= {};
  const queue = (browser.googlefc.callbackQueue ??= []);
  let active = true;
  queue.push({
    CONSENT_API_READY: () => {
      browser.__tcfapi?.("addEventListener", 0, (data, did_work) => {
        if (active) handle_change(did_work && data?.gdprApplies === true);
      });
    },
  });
  return () => {
    active = false;
  };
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

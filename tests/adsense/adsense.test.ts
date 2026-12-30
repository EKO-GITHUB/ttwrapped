import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { GET } from "@/app/ads.txt/route";
import { LANGUAGE_CODES, localize_path } from "@/i18n/languages";
import { Consent_Window, get_ad_units, is_public_entry, watch_consent } from "@/lib/adsense";
import { SITE_URL } from "@/lib/site_url";

const enabled = {
  NODE_ENV: "production",
  VERCEL_ENV: "production",
  ADSENSE_ENABLED: "1",
  ADSENSE_PUBLISHER_ID: "pub-1234567890123456",
  ADSENSE_SLOT_ID: "1234567890",
  ADSENSE_RECTANGLE_SLOT_ID: "0987654321",
} as const;

describe("AdSense", () => {
  test("verification remains available with advertising off, but never for an unconfigured fork or preview", async () => {
    const original = process.env;
    try {
      process.env = { ...enabled, ADSENSE_ENABLED: "0", ADSENSE_SLOT_ID: "", ADSENSE_RECTANGLE_SLOT_ID: "" };
      const file = GET();
      assert.equal(file.status, 200);
      assert.match(file.headers.get("content-type") ?? "", /^text\/plain/);
      assert.equal(await file.text(), "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
      for (const overrides of [
        { VERCEL_ENV: "preview" },
        { VERCEL_ENV: "" },
        { ADSENSE_PUBLISHER_ID: "" },
        { ADSENSE_PUBLISHER_ID: "pub-1234567890123456\ninvalid" },
      ]) {
        process.env = { ...enabled, ...overrides };
        assert.equal(GET().status, 404);
        assert.equal(get_ad_units(process.env), null);
      }
    } finally {
      process.env = original;
    }
  });

  test("only the production switch, a publisher and a valid unit for each ad enable ads", () => {
    assert.deepEqual(get_ad_units(enabled), {
      client: "ca-pub-1234567890123456",
      slots: { banner: "1234567890", rectangle: "0987654321" },
    });
    for (const value of ["", "0", "true", undefined]) {
      assert.equal(get_ad_units({ ...enabled, ADSENSE_ENABLED: value }), null);
      assert.equal(get_ad_units({ ...enabled, ADSENSE_SLOT_ID: value }), null);
      assert.equal(get_ad_units({ ...enabled, ADSENSE_RECTANGLE_SLOT_ID: value }), null);
    }
  });

  test("visitors can change their consent, although Google defines the function for it after the callback", () => {
    for (const gdprApplies of [true, false]) {
      const browser: Consent_Window = {};
      const changes: boolean[] = [];
      const stop = watch_consent(browser, (has_consent_choice) => changes.push(has_consent_choice));

      const listeners: ((data: { gdprApplies?: boolean } | null, did_work: boolean) => void)[] = [];
      browser.__tcfapi = (_command, _version, listener) => listeners.push(listener);
      assert.equal(browser.googlefc?.showRevocationMessage, undefined);
      for (const item of browser.googlefc?.callbackQueue ?? []) item.CONSENT_API_READY();

      for (const listener of listeners) listener({ gdprApplies }, true);
      for (const listener of listeners) listener(null, false);
      assert.deepEqual(changes, [gdprApplies, false]);

      stop();
      for (const listener of listeners) listener({ gdprApplies }, true);
      assert.equal(changes.length, 2);
    }
  });

  test("only a clean public entry in a supported language can load Google", () => {
    for (const language of LANGUAGE_CODES) {
      const home = SITE_URL + localize_path(language, "/");
      assert.equal(is_public_entry(new URL(home), language), language !== "ha" && language !== "sw");
      for (const suffix of ["?open=1", "#friend?videos=10", "#friend", "#demo", "#privacy", "?other=1"]) {
        assert.equal(is_public_entry(new URL(home + suffix), language), false);
      }
    }
    for (const url of ["https://preview.example.org", SITE_URL + "/usage", SITE_URL + "/terms", SITE_URL + "/de"]) {
      assert.equal(is_public_entry(new URL(url), "en"), false);
    }
  });
});

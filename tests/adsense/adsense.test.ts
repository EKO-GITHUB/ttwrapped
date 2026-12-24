import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { GET } from "@/app/ads.txt/route";
import { LANGUAGE_CODES, localize_path } from "@/i18n/languages";
import { get_ad_unit, is_public_entry } from "@/lib/adsense";
import { SITE_URL } from "@/lib/site_url";

const enabled = {
  NODE_ENV: "production",
  VERCEL_ENV: "production",
  ADSENSE_ENABLED: "1",
  ADSENSE_PUBLISHER_ID: "pub-1234567890123456",
  ADSENSE_SLOT_ID: "1234567890",
} as const;

describe("AdSense", () => {
  test("verification remains available with advertising off, but never for an unconfigured fork or preview", async () => {
    const original = process.env;
    try {
      process.env = { ...enabled, ADSENSE_ENABLED: "0", ADSENSE_SLOT_ID: "" };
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
        assert.equal(get_ad_unit(process.env), null);
      }
    } finally {
      process.env = original;
    }
  });

  test("only the production switch and two valid identifiers enable a slot", () => {
    assert.deepEqual(get_ad_unit(enabled), { client: "ca-pub-1234567890123456", slot: "1234567890" });
    for (const value of ["", "0", "true", undefined]) {
      assert.equal(get_ad_unit({ ...enabled, ADSENSE_ENABLED: value }), null);
      assert.equal(get_ad_unit({ ...enabled, ADSENSE_SLOT_ID: value }), null);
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

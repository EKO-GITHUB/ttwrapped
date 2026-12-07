import { NextRequest } from "next/server";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { find_start_language } from "@/i18n/start_language";
import { proxy } from "@/proxy";

const VISIT = { "sec-fetch-dest": "document", "sec-fetch-site": "none" };

const find = (headers: Record<string, string>) => find_start_language(new Headers({ ...VISIT, ...headers }));

describe("the language the site opens in", () => {
  test("is the browser's", () => {
    assert.equal(find({ "accept-language": "de-AT,de;q=0.9,en-US;q=0.8,en;q=0.7" }), "de");
    assert.equal(find({ "accept-language": "zh-TW" }), "zh-hant");
    assert.equal(find({ "accept-language": "is, pl ; q=0.5, fr;q=0.8" }), "fr");
    assert.equal(find({ "accept-language": "de;q=0, it;q=0.1" }), "it");
    assert.equal(find({ "accept-language": "fr", "sec-fetch-site": "cross-site" }), "fr");
  });

  test("is English when the browser asks for none the site has", () => {
    for (const header of ["is-IS,is;q=0.9", "*", "", ";;,,q=1", "de;q=abc"]) {
      assert.equal(find({ "accept-language": header }), "en", header);
    }
    assert.equal(find({}), "en");
  });

  test("is the one somebody picked before", () => {
    assert.equal(find({ "accept-language": "de", cookie: "language=en" }), "en");
    assert.equal(find({ "accept-language": "de", cookie: "other=1; language=zh-hant; more=2" }), "zh-hant");
    assert.equal(find({ "accept-language": "de", cookie: "language=xx" }), "de");
    assert.equal(find({ "accept-language": "de", cookie: "my_language=fr" }), "de");
  });

  test("is English for links on the site, and for whatever doesn't open a document", () => {
    assert.equal(find({ "accept-language": "de", "sec-fetch-site": "same-origin" }), "en");
    assert.equal(find({ "accept-language": "de", "sec-fetch-dest": "empty" }), "en");
    assert.equal(find_start_language(new Headers({ "accept-language": "de" })), "en");
  });

  test("keeps the rest of the address", () => {
    const open = (headers: Record<string, string>) =>
      proxy(new NextRequest("https://ttwrapped.com/?from=friend", { headers: { ...VISIT, ...headers } }));

    const german = open({ "accept-language": "de" });
    assert.equal(german.status, 307);
    assert.equal(german.headers.get("location"), "https://ttwrapped.com/de?from=friend");
    assert.equal(open({ "accept-language": "en-GB" }).headers.get("location"), null);
  });
});

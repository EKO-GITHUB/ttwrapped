import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { get_hashtag_key, unique_favorite_hashtags } from "@/lib/dashboard/hashtags";

const SAVED_ON = "2026-11-01 20:01:00";
const saved = Date.UTC(2026, 10, 1, 20, 1);

describe("unique_favorite_hashtags", () => {
  test("takes the name from the link", () => {
    assert.deepEqual(read("https://www.tiktok.com/tag/moss"), [
      { name: "moss", link: "https://www.tiktok.com/tag/moss", saved },
    ]);
    assert.equal(read("https://www.tiktok.com/tag/caf%C3%A9?lang=en")[0]?.name, "café");
    assert.equal(read("https://www.tiktok.com/tag/2020")[0]?.name, "2020");
  });

  test("never shows the number in a link as the name", () => {
    for (const link of [
      "https://m.tiktok.com/h5/share/tag/123.html",
      "https://m.tiktok.com/h5/share/tag/123.html?lang=en",
      "https://www.tiktokv.com/share/tag/123/",
      "https://www.tiktok.com/share/challenge/123",
    ]) {
      assert.deepEqual(read(link), [{ name: "", link, saved }]);
    }
  });

  test("finds the name for a number in the list of hashtags", () => {
    const listed = [
      { HashtagName: "#fern", HashtagLink: "https://www.tiktok.com/share/challenge/12/" },
      { HashtagName: "moss", HashtagLink: "https://www.tiktok.com/share/challenge/123/" },
      { HashtagName: "2020", HashtagLink: "https://www.tiktok.com/tag/2020" },
    ];
    const link = "https://m.tiktok.com/h5/share/tag/123.html";
    assert.deepEqual(read(link, listed), [{ name: "moss", link, saved }]);
    assert.equal(read("https://m.tiktok.com/h5/share/tag/12.html", listed)[0]?.name, "fern");
    assert.equal(read("https://m.tiktok.com/h5/share/tag/2020.html", listed)[0]?.name, "");
  });

  test("keeps every hashtag without a name, once each", () => {
    const favorites = [1, 2, 1].map((number) => ({
      Date: SAVED_ON,
      Link: `https://m.tiktok.com/h5/share/tag/${number}.html`,
    }));
    assert.equal(unique_favorite_hashtags(favorites, []).length, 2);
    assert.equal(new Set(unique_favorite_hashtags(favorites, []).map(get_hashtag_key)).size, 2);
  });

  test("reads favorites given by name", () => {
    const link = "https://www.tiktok.com/share/challenge/123/";
    assert.deepEqual(unique_favorite_hashtags(["#moss", "moss", " "], []), [{ name: "moss", link: "", saved: null }]);
    assert.deepEqual(unique_favorite_hashtags([{ "Hashtag Name": "#moss", "Hashtag Link": link }], []), [
      { name: "moss", link, saved: null },
    ]);
  });

  test("leaves out what has neither a name nor a web address, and dates that can't be right", () => {
    assert.deepEqual(unique_favorite_hashtags([null, 1, {}, { Date: SAVED_ON, Link: "N/A" }], []), []);
    const link = "https://m.tiktok.com/h5/share/tag/123.html";
    for (const date of ["", "N/A", "1970-01-01 00:00:00"]) {
      assert.deepEqual(unique_favorite_hashtags([{ Date: date, Link: link }], []), [{ name: "", link, saved: null }]);
    }
  });
});

function read(Link: string, listed: Parameters<typeof unique_favorite_hashtags>[1] = []) {
  return unique_favorite_hashtags([{ Date: SAVED_ON, Link }], listed);
}

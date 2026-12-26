import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { get_art_url } from "@/components/slideshow/pictures/animal_art";
import { CHARACTERS, Character_Id } from "@/stores/story/characters";

test("every animal is a square picture of its own", async () => {
  const ids = Object.keys(CHARACTERS) as Character_Id[];
  const urls = ids.map(get_art_url);
  assert.equal(new Set(urls).size, ids.length);
  for (const url of urls) {
    const { format, width, height } = await sharp(Buffer.from(decodeURIComponent(url.split(",")[1]!))).metadata();
    assert.deepEqual({ format, width, height }, { format: "svg", width: 1024, height: 1024 });
  }
});

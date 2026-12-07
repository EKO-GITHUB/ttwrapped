import assert from "node:assert/strict";
import { test } from "node:test";
import { read_time } from "@/lib/file_request";

const DAY = 24 * 60 * 60 * 1000;

test("a request for the file is remembered for two weeks", () => {
  const now = Date.UTC(2026, 11, 20);
  assert.equal(read_time(String(now - 13 * DAY), now), now - 13 * DAY);
  for (const text of [null, "", "soon", String(now - 14 * DAY), String(now + DAY)]) {
    assert.equal(read_time(text, now), null, String(text));
  }
});

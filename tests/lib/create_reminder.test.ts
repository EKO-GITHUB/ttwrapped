import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { create_reminder } from "@/lib/create_reminder";

const NOW = new Date(2026, 11, 30, 23, 40);

describe("create_reminder", () => {
  test("after an hour, or at 6 in the evening of a later day", async () => {
    assert.equal(await get_start({ hours: 1 }), format_utc(new Date(2026, 11, 31, 0, 40)));
    assert.equal(await get_start({ days: 1 }), format_utc(new Date(2026, 11, 31, 18)));
    assert.equal(await get_start({ days: 3 }), format_utc(new Date(2027, 0, 2, 18)));
  });

  test("has short lines that end like calendar apps expect", async () => {
    const text = await create_reminder(NOW, { days: 1 }).text();
    assert.ok(text.endsWith("END:VCALENDAR\r\n"));
    for (const line of text.split("\r\n")) assert.ok(line.length <= 75 && !line.includes("\n"), line);
  });
});

async function get_start(wait: Parameters<typeof create_reminder>[1]) {
  return /DTSTART:(.+)\r/.exec(await create_reminder(NOW, wait).text())?.[1];
}

function format_utc(date: Date) {
  return `${date.toISOString().slice(0, 19).replaceAll(/[-:]/g, "")}Z`;
}

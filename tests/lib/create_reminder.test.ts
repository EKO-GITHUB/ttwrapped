import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { set_texts } from "@/i18n/texts";
import { create_reminder } from "@/lib/create_reminder";
import { read_messages, use_language } from "../use_language";

const NOW = new Date(2026, 11, 30, 23, 40);

describe("create_reminder", () => {
  afterEach(() => use_language("en"));

  test("after an hour, or at 6 in the evening of a later day", async () => {
    assert.equal(await get_start({ hours: 1 }), format_utc(new Date(2026, 11, 31, 0, 40)));
    assert.equal(await get_start({ days: 1 }), format_utc(new Date(2026, 11, 31, 18)));
    assert.equal(await get_start({ days: 3 }), format_utc(new Date(2027, 0, 2, 18)));
  });

  test("tells what to do, in short lines that end like calendar apps expect", async () => {
    const { lines, unfolded } = await read_lines();
    assert.equal(lines.at(-1), "");
    assert.equal(lines.at(-2), "END:VCALENDAR");
    assert.ok(lines.every(is_short), lines.join("\n"));
    assert.ok(unfolded.includes("SUMMARY:Your TikTok file may be ready"));
    assert.ok(
      unfolded.includes(
        String.raw`DESCRIPTION:Download it at tiktok.com/setting/download-your-data within 4 days\, then open it on https://ttwrapped.com/`,
      ),
    );
  });

  test("keeps every character of other scripts, and addresses that can be opened", async () => {
    const reminder_title = "قد يكون ملفك من TikTok جاهزًا 🎉 ".repeat(3).trim();
    const reminder_text = "أولًا, ثانيًا; \\ ثالثًا\n{download_address} {address}";
    set_texts("ar", { page: { ...read_messages("en").page, reminder_title, reminder_text } });

    const { lines, unfolded } = await read_lines();
    assert.ok(lines.every(is_short), lines.join("\n"));
    assert.ok(unfolded.includes(`SUMMARY:${reminder_title}`));
    assert.ok(
      unfolded.includes(
        String.raw`DESCRIPTION:أولًا\, ثانيًا\; \\ ثالثًا\ntiktok.com/setting/download-your-data https://ttwrapped.com/ar`,
      ),
    );
  });
});

async function read_lines() {
  const text = await create_reminder(NOW, { days: 1 }).text();
  return { lines: text.split("\r\n"), unfolded: text.replaceAll("\r\n ", "").split("\r\n") };
}

function is_short(line: string) {
  return new TextEncoder().encode(line).length <= 75 && !line.includes("\n");
}

async function get_start(wait: Parameters<typeof create_reminder>[1]) {
  return /DTSTART:(.+)\r/.exec(await create_reminder(NOW, wait).text())?.[1];
}

function format_utc(date: Date) {
  return `${date.toISOString().slice(0, 19).replaceAll(/[-:]/g, "")}Z`;
}

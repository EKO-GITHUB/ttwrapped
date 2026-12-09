import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { set_texts } from "@/i18n/texts";
import { create_reminder } from "@/lib/create_reminder";
import { type Friend_Numbers, read_friend_hash } from "@/stores/story/friend_numbers";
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
        String.raw`DESCRIPTION:In the TikTok app: Profile > ☰ > Settings and privacy > Account > Download your data > Download data. Download the file within 4 days\, then open it on https://ttwrapped.com/`,
      ),
    );
    assert.ok(unfolded.includes("URL:https://ttwrapped.com/"));
  });

  test("leads back to the friend whose link somebody opened", async () => {
    const friend: Friend_Numbers = { character: "octopus", videos: 240, hearts: 12 };
    const { lines, unfolded } = await read_lines(friend);
    const address = unfolded.find((line) => line.startsWith("URL:"))?.slice("URL:".length) ?? "";
    assert.ok(lines.every(is_short), lines.join("\n"));
    assert.ok(unfolded.some((line) => line.startsWith("DESCRIPTION:") && line.endsWith(address)));
    assert.equal(new URL(address).origin, "https://ttwrapped.com");
    assert.deepEqual(read_friend_hash(new URL(address).hash), friend);
  });

  test("keeps every character of other scripts, and addresses that can be opened", async () => {
    const reminder_title = "قد يكون ملفك من TikTok جاهزًا 🎉 ".repeat(3).trim();
    const reminder_text = "أولًا, ثانيًا; \\ ثالثًا\n{path} {address}";
    set_texts("ar", { page: { ...read_messages("en").page, reminder_title, reminder_text } });

    const { lines, unfolded } = await read_lines();
    assert.ok(lines.every(is_short), lines.join("\n"));
    assert.ok(unfolded.includes(`SUMMARY:${reminder_title}`));
    assert.ok(
      unfolded.includes(
        String.raw`DESCRIPTION:أولًا\, ثانيًا\; \\ ثالثًا\nProfile > ☰ > Settings and privacy > Account > Download your data > Download data https://ttwrapped.com/ar`,
      ),
    );
  });
});

async function read_lines(friend?: Friend_Numbers) {
  const text = await create_reminder(NOW, { days: 1 }, friend).text();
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

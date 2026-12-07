import JSZip from "jszip";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parse_files } from "@/stores/parse_file";
import { recognize_txt } from "@/stores/recognize_txt";

/** Every `pause` seconds a video, newest first, as TikTok writes it in German. */
function list_videos(pause: number, count = 30, [date, link] = ["Datum", "Link"]) {
  const videos = Array.from({ length: count }, (_, index) => {
    const time = new Date(Date.UTC(2026, 10, 1, 20) - index * pause * 1000).toISOString();
    return `${date}: ${time.slice(0, 10)} ${time.slice(11, 19)} UTC\n${link}: https://www.tiktokv.com/share/video/${index}/\n`;
  });
  return videos.join("\n");
}

const CHATS = `>>> Chatverlauf mit stiller_freund::
2026-11-02 20:02:00 UTC ich: bist du da?

>>> Chatverlauf mit friend_1::
2026-11-02 20:02:00 UTC ich: bis gleich
2026-11-01 20:01:00 UTC friend_1: erste Zeile

Notiz: dritte Zeile
`;

const GERMAN = {
  "TikTok/Aktivität/Wiedergabeverlauf.txt": list_videos(12),
  "TikTok/Aktivität/Gefällt mir.txt": list_videos(4000),
  "TikTok/Aktivität/Suchverlauf.txt": "Datum: 2026-11-01 20:01:00 UTC\nSuchbegriff: katzen\n",
  "TikTok/Direktnachrichten/Direktnachrichten.txt": CHATS,
};

describe("recognize_txt", () => {
  test("knows a watch history by its pauses, with any labels", () => {
    for (const labels of [
      ["Date", "Link"],
      ["日期", "链接"],
      ["تاريخ", "رابط"],
    ] as [string, string][]) {
      const file = recognize_txt(list_videos(12, 30, labels));
      assert.equal(file?.path, "Watch History.txt");
      assert.match(file.text, /^Date: 2026-11-01 20:00:00\nLink: https:\/\/www\.tiktokv\.com\/share\/video\/0\/\n/);
      assert.equal(file.text.match(/^Link: /gm)?.length, 30);
    }
    assert.ok(recognize_txt(`\uFEFF${list_videos(12).replaceAll(": ", "：").replaceAll("\n", "\r\n")}`));
  });

  test("leaves out what could be another list", () => {
    assert.equal(recognize_txt(list_videos(4000)), null);
    assert.equal(recognize_txt(list_videos(12, 5)), null);
    assert.equal(recognize_txt(list_videos(12).replaceAll(" UTC\n", " UTC\nMethode: copy\n")), null);
    assert.equal(recognize_txt("Datum: 2026-11-01 20:01:00 UTC\nSuchbegriff: katzen\n"), null);
    assert.equal(recognize_txt("Meine Notizen: alles gut"), null);
  });

  test("finds the names in chats, also of people who never answered", () => {
    const text = recognize_txt(CHATS)?.text ?? "";
    assert.deepEqual(text.match(/^>>>.*$/gm), [
      ">>> Chat History with stiller_freund::",
      ">>> Chat History with friend_1::",
    ]);
    assert.match(text, /Notiz: dritte Zeile/);
    const name_first = recognize_txt(CHATS.replaceAll(/Chatverlauf mit (\w+)/g, "$1 ile sohbet geçmişi"))?.text ?? "";
    assert.match(name_first, /^>>> Chat History with stiller_freund::$/m);
  });
});

describe("a TXT export in another language", () => {
  const choose = (files: Record<string, string | Uint8Array<ArrayBuffer>>) =>
    parse_files(
      Object.entries(files).map(([path, content]) => ({ path, file: new File([content], path.split("/").at(-1)!) })),
      async () => {},
    );

  const check = ([parsed, ...more]: Awaited<ReturnType<typeof choose>>) => {
    assert.equal(more.length, 0);
    assert.equal(parsed?.has_unknown_files, true);
    const data = parsed.data as Record<string, Record<string, Record<string, unknown>>>;
    assert.equal((data["Your Activity"]?.["Watch History"]?.VideoList as unknown[]).length, 30);
    assert.deepEqual(Object.keys(data["Your Activity"] ?? {}), ["Watch History"]);
    assert.deepEqual(Object.keys(data["Direct Message"]?.["Direct Messages"]?.ChatHistory ?? {}), [
      "Chat History with stiller_freund:",
      "Chat History with friend_1:",
    ]);
  };

  test("gives its watch history and chats, as a ZIP, as a folder and as loose files", async () => {
    const archive = new JSZip();
    for (const [path, text] of Object.entries(GERMAN)) archive.file(path, text);
    const zip = new Uint8Array(await archive.generateAsync({ type: "arraybuffer" }));
    check(await choose({ "TikTok_Data.zip": zip }));
    check(await choose(GERMAN));
    check(
      await choose(Object.fromEntries(Object.entries(GERMAN).map(([path, text]) => [path.split("/").at(-1), text]))),
    );
  });

  test("has no unknown files when the only file was recognized", async () => {
    const [parsed] = await choose({ "Wiedergabeverlauf.txt": list_videos(12) });
    assert.equal(parsed?.has_unknown_files, undefined);
    assert.equal(parsed?.only_file, "Watch History.txt");
  });
});

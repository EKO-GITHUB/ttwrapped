import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { get_conversations } from "@/lib/dashboard/conversations";
import { count_searches } from "@/lib/dashboard/count_searches";
import { find_texts, list_findable_texts, split_at_matches, to_search_text } from "@/lib/dashboard/find_text";
import type { Direct_Message, Profile } from "@/types/App_Data_Schema";

const direct_message: Direct_Message = {
  "Direct Messages": {
    ChatHistory: {
      "Chat History with sunny_sam:": [
        { Date: "2026-03-02 10:00:00", From: "me_myself", Content: "See you at the moss garden" },
        { Date: "2026-03-01 10:00:05", From: "sunny_sam", Content: "second" },
        { Date: "2026-03-01 10:00:05", From: "sunny_sam", Content: "first" },
        { Date: "1970-01-01 00:00:00", From: "sunny_sam", Content: "no date" },
      ],
      "Chat History with rain.rita:": [{ Date: "2026-04-01 10:00:00", From: "rain.rita", Content: "" }],
      "Chat History with nobody:": [],
    },
  },
};

describe("get_conversations", () => {
  const conversations = get_conversations(direct_message, null);

  test("lists chats with messages, the longest first, with the other person's name", () => {
    assert.deepEqual(
      conversations.map(({ name, messages, sent }) => [name, messages.length, sent]),
      [
        ["sunny_sam", 3, 1],
        ["rain.rita", 1, 0],
      ],
    );
  });

  test("puts the oldest message first, and keeps the order of messages within one second", () => {
    assert.deepEqual(
      conversations[0]?.messages.map((message) => message.content),
      ["first", "second", "See you at the moss garden"],
    );
  });

  test("knows who the person is from the profile, and from the chat after they changed their username", () => {
    const profile = { "Profile Info": { ProfileMap: { userName: "new_me" } } } as Profile;
    const Date = "2026-03-01 10:00:00";
    const chats: Direct_Message = {
      "Direct Messages": {
        ChatHistory: {
          "Chat History with sunny_sam:": [
            { Date, From: "new_me", Content: "a" },
            { Date, From: "old_me", Content: "b" },
            { Date, From: "sunny_sam", Content: "c" },
          ],
          "Chat History with quiet.quinn:": [{ Date, From: "new_me", Content: "d" }],
        },
      },
    };
    assert.deepEqual(
      get_conversations(chats, profile).map(({ name, sent }) => [name, sent]),
      [
        ["sunny_sam", 2],
        ["quiet.quinn", 1],
      ],
    );
  });
});

describe("find_texts", () => {
  const conversations = get_conversations(direct_message, null);
  const texts = list_findable_texts({
    searches: [
      { Date: "2026-02-01 10:00:00", SearchTerm: "Moss garden" },
      { Date: "", SearchTerm: "moss" },
    ],
    comments: [{ date: "2026-05-01 10:00:00", comment: "so much moss" }],
    conversations,
  });

  test("finds words in searches, comments and messages, newest first, in any case", () => {
    const found = find_texts(texts, conversations, " MOSS ");
    assert.deepEqual(
      found.texts.map((item) => [item.kind, item.text]),
      [
        ["comment", "so much moss"],
        ["message", "See you at the moss garden"],
        ["search", "Moss garden"],
        ["search", "moss"],
      ],
    );
    assert.deepEqual(found.counts, { search: 2, comment: 1, message: 1 });
  });

  test("says where a message is in its chat", () => {
    const [found] = find_texts(texts, conversations, "see you").texts;
    assert.equal(found?.message?.conversation.name, "sunny_sam");
    assert.equal(found?.message?.index, 2);
  });

  test("finds people by name, with or without the @", () => {
    for (const query of ["sunny", "@sunny_sam"]) {
      assert.deepEqual(
        find_texts(texts, conversations, query).conversations.map((chat) => chat.name),
        ["sunny_sam"],
      );
    }
  });

  test("finds nothing without a query", () => {
    assert.deepEqual(find_texts(texts, conversations, "  "), {
      conversations: [],
      texts: [],
      counts: { search: 0, comment: 0, message: 0 },
    });
  });
});

describe("split_at_matches", () => {
  test("puts the matches in odd places and reads the query as plain text", () => {
    assert.deepEqual(split_at_matches("Moss garden", "moss"), ["", "Moss", " garden"]);
    assert.deepEqual(split_at_matches("what? (yes)", "? ("), ["what", "? (", "yes)"]);
    assert.deepEqual(split_at_matches("text", ""), ["text"]);
  });

  test("finds Turkish words with either kind of i", () => {
    for (const query of ["istanbul", "ISTANBUL", "İSTANBUL", "ıstanbul"]) {
      assert.ok(to_search_text("İstanbul gezisi").includes(to_search_text(query)), query);
      assert.deepEqual(split_at_matches("İstanbul gezisi", query), ["", "İstanbul", " gezisi"]);
    }
  });
});

describe("count_searches", () => {
  test("counts a term in any case once, as last typed, the most frequent first", () => {
    const counts = count_searches([
      { Date: "2026-03-03 10:00:00", SearchTerm: "Tin Whistle" },
      { Date: "2026-03-02 10:00:00", SearchTerm: "paper boats" },
      { Date: "2026-03-01 10:00:00", SearchTerm: "tin whistle " },
      { Date: "", SearchTerm: " " },
    ]);
    assert.deepEqual(
      counts.map(({ term, times }) => [term, times]),
      [
        ["Tin Whistle", 2],
        ["paper boats", 1],
      ],
    );
    assert.equal(counts[0]?.first_time, Date.UTC(2026, 2, 1, 10));
    assert.equal(counts[0]?.last_time, Date.UTC(2026, 2, 3, 10));
  });
});

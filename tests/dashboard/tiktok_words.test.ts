import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { describe_audience, find_audience } from "@/lib/dashboard/audience";
import { describe_share } from "@/lib/dashboard/describe_share";
import { get_areas_with_loss } from "@/stores/schema_drift";
import { validate_sections } from "@/stores/validate_sections";
import { use_language } from "../use_language";

describe("TikTok's English words", () => {
  afterEach(() => use_language("en"));

  test("a share says what was shared and how", () => {
    const describe_both = (SharedContent: string, Method: string) => describe_share({ SharedContent, Method });
    assert.equal(describe_both("share_video", "chat_head"), "Video · TikTok message");
    assert.equal(describe_both("video", "copy"), "Video · Copied link");
    assert.equal(describe_both("share_live", "whatsapp"), "TikTok LIVE · WhatsApp");
    assert.equal(describe_both("", "more"), "Another app");
    assert.equal(describe_both("N/A", ""), "No details");

    use_language("de");
    assert.equal(describe_both("share_profile", "sms"), "Profil · SMS");
  });

  test("a share keeps the words that aren't known", () => {
    assert.equal(describe_share({ SharedContent: "share_sticker", Method: "chatter" }), "share_sticker · chatter");
    assert.equal(describe_share({ SharedContent: "", Method: "constructor" }), "constructor");
  });

  test("who can see or do something", () => {
    use_language("de");
    const describe_word = (word: string) => {
      const audience = find_audience(word);
      return audience && describe_audience(audience);
    };
    assert.equal(describe_word("Everyone"), "Alle");
    assert.equal(describe_word("Only Me"), "Nur ich");
    assert.equal(describe_word("Followers"), "Follower");
    assert.equal(describe_word("Iedereen"), null);
  });

  test("a part that can't be read has the name the dashboard gives it", () => {
    use_language("de");
    const { schema_issues } = validate_sections({ Comment: { Comments: { CommentsList: "none" } } });
    const areas = get_areas_with_loss(schema_issues, "all");
    assert.ok(areas.includes("Kommentare"));
    assert.ok(areas.includes("Blockierte Konten"), "a missing section is named by its parts");
    assert.ok(!areas.some((area) => /›|App Settings|Your Activity/.test(area)), areas.join());
  });
});

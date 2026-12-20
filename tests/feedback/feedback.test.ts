import { RekognitionClient } from "@aws-sdk/client-rekognition";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import JSZip from "jszip";
import assert from "node:assert/strict";
import { afterEach, describe, mock, test } from "node:test";
import sharp from "sharp";
import { POST } from "@/app/api/feedback/route";
import { get_feedback_config } from "@/lib/feedback/config";
import { process_feedback, reserve_feedback } from "@/lib/feedback/server";
import { Counts_File } from "@/lib/habit_counts/server/counts_file";

const message = "ありがとう!";
const feedback = { message, website: "" } as const;
const delivery = {
  file: { read: async () => null, write: async () => true },
  mail: {
    role: "arn:aws:iam::123456789012:role/feedback-test",
    from: "notes@example.org",
    to: "inbox+support@example.net",
    region: "us-east-1",
  },
};
const live = {
  VERCEL_ENV: "production",
  BLOB_STORE_ID: "a",
  CONTACT_EMAIL: "help@example.org",
  FEEDBACK_AWS_ROLE_ARN: delivery.mail.role,
  FEEDBACK_AWS_REGION: delivery.mail.region,
  FEEDBACK_FROM_EMAIL: delivery.mail.from,
  FEEDBACK_TO_EMAIL: delivery.mail.to,
  FEEDBACK_ALLOWED_ORIGINS: "https://example.org, https://www.example.org",
};

describe("private feedback", () => {
  const env = process.env;
  afterEach(() => {
    mock.restoreAll();
    process.env = env;
  });

  test("keeps the public contact independent of the private mailbox and supports forwarding", () => {
    assert.deepEqual(get_feedback_config(live), {
      mode: "live",
      mail: delivery.mail,
      allowed_origins: new Set(["https://example.org", "https://www.example.org"]),
    });
    const relay = get_feedback_config({
      ...live,
      FEEDBACK_AWS_REGION: undefined,
      FEEDBACK_TO_EMAIL: undefined,
      FEEDBACK_RELAY_EMAIL: "help-test@example.org",
      FEEDBACK_ALLOWED_ORIGINS: undefined,
      SCHEMA_REPORT_ALLOWED_ORIGINS: "https://example.org",
    });
    assert.equal(relay.mode, "live");
    assert.deepEqual(relay.mail, { ...delivery.mail, region: "eu-west-1", to: "help-test@example.org" });
    assert.deepEqual(relay.allowed_origins, new Set(["https://example.org"]));
  });

  test("fails closed on missing, conflicting or invalid settings and never delivers from previews", () => {
    for (const key of Object.keys(live)) {
      assert.equal(get_feedback_config({ ...live, [key]: " " }).mode, "off", key);
    }
    for (const override of [
      { VERCEL_ENV: "preview", NODE_ENV: "development" },
      { FEEDBACK_AWS_ROLE_ARN: "role" },
      { FEEDBACK_AWS_REGION: "some region" },
      { FEEDBACK_FROM_EMAIL: "invalid" },
      { FEEDBACK_TO_EMAIL: "a@example.org,b@example.org" },
      { FEEDBACK_TO_EMAIL: live.FEEDBACK_FROM_EMAIL.toUpperCase() },
      { FEEDBACK_RELAY_EMAIL: live.CONTACT_EMAIL },
      { FEEDBACK_ALLOWED_ORIGINS: undefined },
      { FEEDBACK_ALLOWED_ORIGINS: "https://example.org, *" },
      { FEEDBACK_ALLOWED_ORIGINS: "http://example.org" },
      { FEEDBACK_ALLOWED_ORIGINS: "https://example.org/path" },
    ]) {
      assert.equal(get_feedback_config({ ...live, ...override }).mode, "off");
    }
  });

  test("production accepts only configured origins and never takes a destination from a visitor", async () => {
    process.env = {
      ...env,
      ...live,
      SCHEMA_REPORT_ALLOWED_ORIGINS: "https://other.example.org",
      FEEDBACK_RELAY_EMAIL: "",
    };
    const send = (origin: string) =>
      POST(
        new Request("https://example.org/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: origin },
          body: JSON.stringify({ ...feedback, to: "other@example.net" }),
        }),
      );
    assert.equal((await send("https://other.example.org")).status, 403);
    assert.equal((await send("https://ttwrapped.com")).status, 403);
    assert.equal((await send("https://example.org")).status, 422);
    process.env.FEEDBACK_TO_EMAIL = "";
    assert.equal((await send("https://example.org")).status, 503);
  });

  test("local validation accepts Unicode, rejects extra data, header injection, spam and invalid pictures", async () => {
    process.env = { ...env, VERCEL_ENV: "development", NODE_ENV: "development" };
    const mail = mock.method(SESv2Client.prototype, "send", async () => ({}));
    const scans = mock.method(RekognitionClient.prototype, "send", async () => ({}));
    const send = async (extra: object, origin = "http://localhost:3000") => {
      const response = await POST(
        new Request("http://localhost:3000/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: origin },
          body: JSON.stringify({ ...feedback, ...extra }),
        }),
      );
      return [response.status, (await response.json()).result];
    };
    assert.deepEqual(await send({}), [200, "dry_run"]);
    assert.deepEqual(await send({ image: await sample_image() }), [200, "dry_run"]);
    assert.deepEqual(await send({}, "https://example.com"), [403, "forbidden"]);
    for (const extra of [
      { website: "filled" },
      { message: " " },
      { message: "a".repeat(2001) },
      { to: "other@example.org" },
      { email: "a@example.org\r\nBcc: other@example.org" },
      { image: "data:image/svg+xml,..." },
    ]) {
      assert.deepEqual(await send(extra), [422, "invalid"]);
    }
    assert.deepEqual(await send({ image: "/9j/AAAA" }), [422, "image"]);
    assert.deepEqual(await send({ image: "x".repeat(2_100_000) }), [413, "too_large"]);
    assert.equal(mail.mock.callCount(), 0);
    assert.equal(scans.mock.callCount(), 0);
  });

  test("reserves at most three attempts per minute and twenty a day across instances", async () => {
    let saved: { text: string; version: string } | null = null;
    const file: Counts_File = {
      read: async () => saved,
      write: async (text, version) => {
        if ((saved?.version ?? null) !== version) return false;
        saved = { text, version: text };
        return true;
      },
    };
    const at = (minute: number) => reserve_feedback(file, new Date(Date.UTC(2026, 11, 1, 0, minute)));
    assert.deepEqual(await Promise.all([at(0), at(0)]), [true, false]);
    assert.equal(await at(0), true);
    assert.equal(await at(0), true);
    assert.equal(await at(0), false);
    for (let i = 1; i <= 17; i++) assert.equal(await at(i), true);
    assert.equal(await at(18), false);
    assert.equal(await at(1440), true);
    assert.deepEqual(JSON.parse((await file.read())!.text), { minute: "2026-12-02T00:00", recent: 1, today: 1 });
  });

  test("blocked, inconclusive and failed scans never reach the mailbox, and limits run first", async () => {
    process.env = { ...env, VERCEL_OIDC_TOKEN: "fake" };
    const mail = mock.method(SESv2Client.prototype, "send", async () => ({}));
    const photo = { ...feedback, image: await sample_image() };
    const scans = mock.method(RekognitionClient.prototype, "send", async () => ({
      ModerationLabels: [{ Name: "Explicit" }],
    }));
    const full = { ...delivery, file: { ...delivery.file, write: async () => false } };
    assert.equal(await process_feedback(photo, full), "limited");
    assert.equal(scans.mock.callCount(), 0);
    assert.equal(await process_feedback(photo, delivery), "image");
    scans.mock.mockImplementation(async () => ({}));
    assert.equal(await process_feedback(photo, delivery), "image");
    scans.mock.mockImplementation(async () => {
      throw new Error("offline");
    });
    assert.equal(await process_feedback(photo, delivery), "image");
    assert.equal(scans.mock.callCount(), 3);
    assert.equal(mail.mock.callCount(), 0);
  });

  test("only the exact screened bytes reach the ZIP, with a fixed destination and optional Reply-To", async () => {
    process.env = { ...env, VERCEL_OIDC_TOKEN: "fake" };
    const scans = mock.method(RekognitionClient.prototype, "send", async () => ({ ModerationLabels: [] }));
    const mail = mock.method(SESv2Client.prototype, "send", async () => ({ MessageId: "accepted" }));
    const email = "user@example.org";
    const image = await sample_image();
    assert.equal(await process_feedback({ ...feedback, email, image }, delivery), "sent");
    const sent = mail.mock.calls[0]!.arguments[0];
    assert.ok(sent instanceof SendEmailCommand);
    assert.equal(sent.input.FromEmailAddress, "TTWrapped <notes@example.org>");
    assert.deepEqual(sent.input.Destination, { ToAddresses: ["inbox+support@example.net"] });
    assert.deepEqual(sent.input.ReplyToAddresses, [email]);
    const content = sent.input.Content?.Simple;
    assert.deepEqual(content?.Body, { Text: { Data: message, Charset: "UTF-8" } });
    const attachment = content?.Attachments?.[0];
    assert.equal(attachment?.FileName, "screenshot.zip");
    assert.equal(attachment?.ContentDisposition, "ATTACHMENT");
    assert.ok(attachment?.RawContent);
    const archive = await JSZip.loadAsync(attachment.RawContent);
    const bytes = await archive.file("screenshot.jpg")!.async("nodebuffer");
    const command = scans.mock.calls[0]!.arguments[0];
    assert.deepEqual(command?.input, { Image: { Bytes: bytes }, MinConfidence: 40 });
    assert.notEqual(bytes.toString("base64"), image);
    assert.equal((await sharp(bytes).metadata()).exif, undefined);
    assert.equal(await process_feedback(feedback, delivery), "sent");
    const anonymous = mail.mock.calls[1]!.arguments[0];
    assert.ok(anonymous instanceof SendEmailCommand);
    assert.equal(anonymous.input.ReplyToAddresses, undefined);
    assert.equal(anonymous.input.Content?.Simple?.Attachments, undefined);
    assert.equal(scans.mock.callCount(), 1);
    mail.mock.mockImplementation(async () => ({}));
    assert.equal(await process_feedback(feedback, delivery), "unavailable");
  });
});

async function sample_image() {
  const bytes = await sharp({ create: { width: 240, height: 160, channels: 3, background: "white" } })
    .withMetadata()
    .jpeg()
    .toBuffer();
  return bytes.toString("base64");
}

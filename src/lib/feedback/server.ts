import { DetectModerationLabelsCommand, RekognitionClient } from "@aws-sdk/client-rekognition";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { fromWebToken } from "@aws-sdk/credential-provider-web-identity";
import { getVercelOidcTokenSync } from "@vercel/oidc";
import JSZip from "jszip";
import "server-only";
import sharp from "sharp";
import { z } from "zod";
import type { Feedback_Mail } from "@/lib/feedback/config";
import { MAX_IMAGE_LENGTH, MAX_MESSAGE } from "@/lib/feedback/limits";
import { Counts_File } from "@/lib/habit_counts/server/counts_file";

export const Feedback_Schema = z.strictObject({
  message: z.string().max(MAX_MESSAGE).trim().min(1),
  email: z.email({ pattern: z.regexes.html5Email }).max(254).optional(),
  image: z.string().max(MAX_IMAGE_LENGTH).startsWith("/9j/").optional(),
  website: z.literal(""),
});

const Limit_Schema = z.strictObject({
  minute: z.string(),
  recent: z.int().nonnegative(),
  today: z.int().nonnegative(),
});

// Reserve before screening. Only aggregate counts go to Blob, including rejected attempts.
export async function reserve_feedback(file: Counts_File, now: Date) {
  const minute = now.toISOString().slice(0, 16);
  const current = await file.read();
  const last = current && Limit_Schema.parse(JSON.parse(current.text));
  if (last && last.minute > minute) return false;
  const recent = last?.minute === minute ? last.recent : 0;
  const today = last?.minute.slice(0, 10) === minute.slice(0, 10) ? last.today : 0;
  if (recent >= 3 || today >= 20) return false;
  return file.write(JSON.stringify({ minute, recent: recent + 1, today: today + 1 }), current?.version ?? null);
}

async function clean_image(image: string) {
  const bytes = Buffer.from(image, "base64");
  if (bytes.toString("base64") !== image) throw new Error("Invalid encoding");
  const photo = sharp(bytes, { limitInputPixels: 1600 * 1600, failOn: "warning" });
  const { format, width, height } = await photo.metadata();
  if (format !== "jpeg" || Math.max(width, height) > 1600 || Math.min(width, height) < 80) {
    throw new Error("Invalid image");
  }
  // Re-encode even if the client already did, stripping metadata and anything appended to the file.
  return photo.jpeg({ quality: 90 }).toBuffer();
}

function aws_config({ role, region }: Feedback_Mail) {
  return {
    region,
    maxAttempts: 1,
    credentials: fromWebToken({
      roleArn: role,
      webIdentityToken: getVercelOidcTokenSync(),
      clientConfig: { region },
    }),
  };
}

async function passes_screening(bytes: Buffer, config: ReturnType<typeof aws_config>) {
  const client = new RekognitionClient(config);
  const command = new DetectModerationLabelsCommand({ Image: { Bytes: bytes }, MinConfidence: 40 });
  const result = await client.send(command, { abortSignal: AbortSignal.timeout(8000) });
  return Array.isArray(result.ModerationLabels) && result.ModerationLabels.length === 0;
}

type Feedback = z.infer<typeof Feedback_Schema>;

type Delivery = { file: Counts_File; mail: Feedback_Mail };

export async function process_feedback(feedback: Feedback, delivery: Delivery | null) {
  if (delivery && !(await reserve_feedback(delivery.file, new Date()))) return "limited";
  const config = delivery && aws_config(delivery.mail);
  let image: Buffer | undefined;
  if (feedback.image) {
    try {
      image = await clean_image(feedback.image);
      if (config && !(await passes_screening(image, config))) return "image";
    } catch {
      return "image";
    }
  }
  if (!config || !delivery) return "dry_run";
  return (await deliver_feedback(config, delivery.mail, feedback, image)) ? "sent" : "unavailable";
}

async function deliver_feedback(
  config: ReturnType<typeof aws_config>,
  { from, to }: Feedback_Mail,
  { message, email }: Feedback,
  approved_image?: Buffer,
) {
  // Even a false negative should take a deliberate action to view in the inbox.
  const archive =
    approved_image && (await new JSZip().file("screenshot.jpg", approved_image).generateAsync({ type: "nodebuffer" }));
  const command = new SendEmailCommand({
    FromEmailAddress: `TTWrapped <${from}>`,
    Destination: { ToAddresses: [to] },
    ReplyToAddresses: email ? [email] : undefined,
    Content: {
      Simple: {
        Subject: { Data: email ? "TTWrapped feedback" : "TTWrapped feedback (no reply address)" },
        Body: { Text: { Data: message, Charset: "UTF-8" } },
        Attachments: archive
          ? [
              {
                FileName: "screenshot.zip",
                ContentType: "application/zip",
                ContentDisposition: "ATTACHMENT",
                ContentTransferEncoding: "BASE64",
                RawContent: archive,
              },
            ]
          : undefined,
      },
    },
  });
  const client = new SESv2Client(config);
  const result = await client.send(command, { abortSignal: AbortSignal.timeout(8000) });
  return Boolean(result.MessageId);
}

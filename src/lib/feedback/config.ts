import { z } from "zod";
import { has_store } from "../habit_counts/has_store";

type Env = Record<string, string | undefined>;

const address = z.email().max(254);
const Mail_Schema = z
  .object({
    role: z.string().regex(/^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/),
    region: z.string().regex(/^[a-z]{2}(?:-[a-z]+)+-\d+$/),
    from: address,
    to: address,
  })
  .refine(({ from, to }) => from.toLowerCase() !== to.toLowerCase());

export type Feedback_Mail = z.infer<typeof Mail_Schema>;

// next.config.ts inlines only the mode. Never expose the destination or AWS settings to the client.
export function get_feedback_config(env: Env) {
  if (env.VERCEL_ENV !== "production") {
    const local = !env.VERCEL_ENV || env.VERCEL_ENV === "development";
    return local && (env.NODE_ENV === "development" || env.NODE_ENV === "test")
      ? { mode: "dry_run" as const }
      : { mode: "off" as const };
  }
  const direct = env.FEEDBACK_TO_EMAIL?.trim();
  const relay = env.FEEDBACK_RELAY_EMAIL?.trim();
  if ((direct && relay) || !address.safeParse(env.CONTACT_EMAIL?.trim()).success) return { mode: "off" as const };
  const mail = Mail_Schema.safeParse({
    role: env.FEEDBACK_AWS_ROLE_ARN?.trim(),
    region: env.FEEDBACK_AWS_REGION?.trim() ?? "eu-west-1",
    from: env.FEEDBACK_FROM_EMAIL?.trim(),
    to: direct || relay,
  });
  const origins = (env.FEEDBACK_ALLOWED_ORIGINS ?? env.SCHEMA_REPORT_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim());
  if (!mail.success || !has_store(env) || !origins.every(is_https_origin)) return { mode: "off" as const };
  return { mode: "live" as const, mail: mail.data, allowed_origins: new Set(origins) };
}

function is_https_origin(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value;
  } catch {
    return false;
  }
}

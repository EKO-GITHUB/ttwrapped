import { createPrivateKey, sign } from "node:crypto";
import "server-only";
import { z } from "zod";
import type { Github_Auth } from "./report_config";

export type Cached_Token = { value: string; refresh_at_ms: number };

export type Token_Request = { path: string; body: string };

const JWT_BACKDATE_S = 60;
const JWT_LIFETIME_S = 540;
const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000;
/**
 * GitHub promises no token length: installation tokens grew from 40 to about 390 characters in 2026. The cap only
 * keeps an absurd value out of the Authorization header; the character set is what keeps the header safe.
 */
const MAX_TOKEN_LENGTH = 4096;

const Token_Response_Schema = z.object({
  token: z
    .string()
    .min(20)
    .max(MAX_TOKEN_LENGTH)
    .regex(/^[A-Za-z0-9_.-]+$/),
  expires_at: z.string(),
});

/** RS256 JWT for authenticating as the GitHub App (iat backdated 60 s for clock drift, 9 minute lifetime). */
export function create_app_jwt(client_id: string, private_key_pem: string, now_ms: number): string {
  const now_s = Math.floor(now_ms / 1000);
  const header = encode_segment({ alg: "RS256", typ: "JWT" });
  const payload = encode_segment({ iat: now_s - JWT_BACKDATE_S, exp: now_s + JWT_LIFETIME_S, iss: client_id });
  const signing_input = `${header}.${payload}`;
  const signature = sign("sha256", Buffer.from(signing_input), createPrivateKey(private_key_pem));
  return `${signing_input}.${signature.toString("base64url")}`;
}

/** Installation-token request scoped to the one repository and to Issues write only. */
export function build_token_request(auth: Extract<Github_Auth, { kind: "app" }>): Token_Request {
  return {
    path: `/app/installations/${auth.installation_id}/access_tokens`,
    body: JSON.stringify({ repository_ids: [auth.repo_id], permissions: { issues: "write" } }),
  };
}

/** Parses the token response; the token is cached until 5 minutes before it expires. Null when malformed. */
export function parse_token_response(json: unknown): Cached_Token | null {
  const parsed = Token_Response_Schema.safeParse(json);
  if (!parsed.success) return null;
  const expires_at_ms = Date.parse(parsed.data.expires_at);
  if (!Number.isFinite(expires_at_ms)) return null;
  return { value: parsed.data.token, refresh_at_ms: expires_at_ms - TOKEN_REFRESH_MARGIN_MS };
}

export function is_token_fresh(token: Cached_Token | null, now_ms: number): token is Cached_Token {
  return token !== null && token.refresh_at_ms > now_ms;
}

function encode_segment(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

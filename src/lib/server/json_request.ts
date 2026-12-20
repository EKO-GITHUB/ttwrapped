import "server-only";

type Rejection = {
  status: 400 | 403 | 413 | 415;
  error: "bad_request" | "forbidden" | "too_large" | "unsupported_media_type";
  /** For the log. */
  code: string;
};

/**
 * The JSON body of a POST from the site itself, or why it isn't accepted. Only feedback needs UTF-8. Never reads
 * IP or user-agent headers.
 */
export async function read_json_request(
  request: Request,
  {
    max_bytes,
    allowed_origins,
    allow_utf8 = false,
  }: { max_bytes: number; allowed_origins: ReadonlySet<string>; allow_utf8?: boolean },
): Promise<{ json: unknown } | Rejection> {
  if (!is_json_content_type(request.headers.get("content-type"))) {
    return { status: 415, error: "unsupported_media_type", code: "bad_content_type" };
  }
  if (!is_allowed_origin(request.headers, allowed_origins)) {
    return { status: 403, error: "forbidden", code: "bad_origin" };
  }

  const declared_length = request.headers.get("content-length");
  if (declared_length !== null && !/^\d{1,12}$/.test(declared_length.trim())) {
    return { status: 400, error: "bad_request", code: "bad_length" };
  }
  if (declared_length !== null && Number(declared_length) > max_bytes) {
    return { status: 413, error: "too_large", code: "too_large" };
  }

  const body = await read_limited_body(request, max_bytes);
  if (body === "too_large") return { status: 413, error: "too_large", code: "too_large" };
  if (body === "unreadable") return { status: 400, error: "bad_request", code: "unreadable_body" };
  if (!allow_utf8 && !body.every((byte) => byte < 0x80))
    return { status: 400, error: "bad_request", code: "non_ascii" };

  const json = parse_json(body);
  return json === undefined ? { status: 400, error: "bad_request", code: "bad_json" } : { json };
}

/** Exactly application/json; a charset parameter, if present, must be utf-8. Blocks text/plain form CSRF. */
function is_json_content_type(value: string | null): boolean {
  if (!value) return false;
  const [media_type = "", ...parameters] = value.split(";");
  if (media_type.trim().toLowerCase() !== "application/json") return false;
  return parameters.every((parameter) => {
    const [name = "", ...rest] = parameter.split("=");
    if (name.trim().toLowerCase() !== "charset") return true;
    return (
      rest
        .join("=")
        .trim()
        .replace(/^"(.*)"$/, "$1")
        .toLowerCase() === "utf-8"
    );
  });
}

function is_allowed_origin(headers: Headers, allowed_origins: ReadonlySet<string>): boolean {
  const origin = headers.get("origin");
  if (!origin || !allowed_origins.has(origin)) return false;
  const fetch_site = headers.get("sec-fetch-site");
  return fetch_site === null || fetch_site === "same-origin";
}

/** Reads the body while counting bytes, so a chunked body without Content-Length is capped too. */
async function read_limited_body(
  request: Request,
  max_bytes: number,
): Promise<Uint8Array | "too_large" | "unreadable"> {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max_bytes) {
        await reader.cancel().catch(() => undefined);
        return "too_large";
      }
      chunks.push(value);
    }
  } catch {
    return "unreadable";
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function parse_json(body: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch {
    return undefined;
  }
}

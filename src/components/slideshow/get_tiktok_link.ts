const TIKTOK_HOSTS = ["tiktok.com", "tiktokv.com"];

/** A link from the export that is safe to open, or null: a changed file could point anywhere. */
export function get_tiktok_link(link: string | undefined) {
  const url = read_url(link);
  const is_tiktok = TIKTOK_HOSTS.some((host) => url?.hostname === host || url?.hostname.endsWith(`.${host}`));
  return url?.protocol === "https:" && is_tiktok ? url.href : null;
}

/** `URL.parse` is missing in Safari before 18. */
function read_url(link: string | undefined) {
  try {
    return new URL(link ?? "");
  } catch {
    return null;
  }
}

/** TikTok writes "None" or "N/A" where somebody left a field of their profile or a post empty. */
export function get_given_text(text: string | undefined): string {
  const trimmed = text?.trim() ?? "";
  return /^(none|n\/a)$/i.test(trimmed) ? "" : trimmed;
}

/** A browser would ask TTWrapped's own server for anything that isn't a whole web address. */
export function get_web_address(text: string | undefined): string {
  const address = get_given_text(text);
  return /^https?:\/\//i.test(address) ? address : "";
}

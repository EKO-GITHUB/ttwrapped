/** Also used by next.config.ts while building, so it can't import anything. */
export function has_store(env: Record<string, string | undefined>) {
  return Boolean(env.BLOB_STORE_ID?.trim() || env.BLOB_READ_WRITE_TOKEN?.trim());
}

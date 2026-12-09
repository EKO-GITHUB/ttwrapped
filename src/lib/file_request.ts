/** When somebody last went from here to TikTok's download page. Kept in their browser only. */
const STORAGE_KEY = "file_requested_at";
const DAY = 24 * 60 * 60 * 1000;
/** TikTok keeps a file for a few days, so after this they have it or gave up. */
const REMEMBERED_FOR = 14 * DAY;

export const DOWNLOAD_PAGE = "https://www.tiktok.com/setting/download-your-data";

const listeners = new Set<() => void>();
let requested_at: number | null | undefined;

/** Shows from the next visit on: something that appears above the button just pressed would move it away. */
export function remember_file_request(now = Date.now()) {
  use_storage((storage) => storage.setItem(STORAGE_KEY, String(now)));
}

export function forget_file_request() {
  use_storage((storage) => storage.removeItem(STORAGE_KEY));
  requested_at = null;
  for (const listener of listeners) listener();
}

export function get_file_request(): number | null {
  requested_at ??= use_storage(read_request) ?? null;
  return requested_at;
}

export function subscribe_to_file_request(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Deletes a date that is too old, because the privacy texts say that the browser keeps it for two weeks. */
function read_request(storage: Storage) {
  const time = read_time(storage.getItem(STORAGE_KEY), Date.now());
  if (time === null) storage.removeItem(STORAGE_KEY);
  return time;
}

export function read_time(text: string | null, now: number) {
  const time = Number(text ?? Number.NaN);
  return time <= now && time > now - REMEMBERED_FOR ? time : null;
}

/** Browsers can refuse storage, for example in private windows. */
function use_storage<Value>(action: (storage: Storage) => Value): Value | null {
  try {
    return action(window.localStorage);
  } catch {
    return null;
  }
}

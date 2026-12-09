import { load_result_texts } from "@/i18n/texts";

type Load_Part = () => Promise<unknown>;

const IMAGES_AT_ONCE = 6;

export const load_slideshow = () => with_texts(() => import("@/components/slideshow/Story_Slideshow"));
export const load_complete = () => with_texts(() => import("@/components/slideshow/Slideshow_Complete"));
export const load_friend_bar = () => with_texts(() => import("@/components/custom/Friend_Bar"));
export const load_dashboard = () => with_texts(() => import("@/components/analytics/Analytics_Dashboard"));

/**
 * Everything loaded on demand between choosing a file and saving the story's images, in the order it is needed. When
 * such an `import()` is added elsewhere, add it here too. The demo isn't here: it is large, and only needed without a file.
 * Neither is the friend bar: whoever comes with a friend's link needs it at once, and nobody else does.
 */
const PARTS: Load_Part[] = [
  () => import("jszip"),
  load_slideshow,
  load_complete,
  load_dashboard,
  async () => (await import("@/components/slideshow/pictures/picture_fonts")).load_story_fonts(),
  load_story_images,
];

let has_started = false;

/** The texts come first, so the modules of a view can use them in constants. */
async function with_texts<Module>(load_view: () => Promise<Module>): Promise<Module> {
  await load_result_texts();
  return load_view();
}

/**
 * Loads the rest of the app in the background, so it keeps working when the connection drops. Starts when the page has
 * loaded and the browser has nothing else to do, and goes one part at a time. Visitors who asked their browser to save
 * data get each part when they need it instead.
 */
export async function preload_app(): Promise<void> {
  if (has_started || is_saving_data()) return;
  has_started = true;

  await wait_for_page_load();
  for (const load_part of PARTS) {
    await wait_for_idle();
    await load_when_online(load_part);
  }
}

/** A part that can't be loaded while online is left for when it is needed, which tries again and shows the error. */
async function load_when_online(load_part: Load_Part): Promise<void> {
  try {
    await load_part();
  } catch {
    if (navigator.onLine) return;
    await new Promise((resolve) => window.addEventListener("online", resolve, { once: true }));
    await load_part().catch(() => {});
  }
}

/** Puts the images in the browser's cache, which keeps them because of their Cache-Control header in next.config.ts. */
async function load_story_images(): Promise<void> {
  const { STORY_IMAGES } = await import("@/lib/story_images");
  for (let start = 0; start < STORY_IMAGES.length; start += IMAGES_AT_ONCE) {
    const images = STORY_IMAGES.slice(start, start + IMAGES_AT_ONCE);
    await Promise.all(images.map(async (url) => (await fetch(url, { priority: "low" })).blob()));
  }
}

function wait_for_page_load(): Promise<unknown> {
  if (document.readyState === "complete") return Promise.resolve();
  return new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
}

/** Safari has no `requestIdleCallback`. */
function wait_for_idle(): Promise<unknown> {
  return new Promise((resolve) => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(resolve, { timeout: 5000 });
    else setTimeout(resolve, 200);
  });
}

function is_saving_data(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return connection?.saveData === true;
}

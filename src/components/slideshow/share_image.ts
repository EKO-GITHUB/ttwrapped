import { is_in_app_browser } from "@/lib/is_in_app_browser";
import { save_file } from "@/lib/save_file";

/** "maybe_saved" in browsers that often ignore a download without saying so. */
export type Share_Result = "shared" | "copied" | "saved" | "maybe_saved" | "cancelled" | "failed";

/** Phones, Safari, and Chrome and Edge on most computers can hand an image to another app. */
export function can_share_images() {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  return navigator.canShare({ files: [new File([""], "image.png", { type: "image/png" })] });
}

export function can_copy_images() {
  return typeof ClipboardItem === "function" && typeof navigator.clipboard?.write === "function";
}

/** Only the image, without text or a link. Where it goes is up to the person. */
export async function share_image(blob: Blob, file_name: string): Promise<Share_Result> {
  try {
    await navigator.share({ files: [new File([blob], file_name, { type: "image/png" })] });
    return "shared";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "failed";
  }
}

export async function copy_image(blob: Blob): Promise<Share_Result> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return "copied";
  } catch {
    return "failed";
  }
}

export async function copy_text(text: string): Promise<Share_Result> {
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

export function save_image(blob: Blob, file_name: string): Share_Result {
  save_file(blob, file_name);
  return is_in_app_browser() ? "maybe_saved" : "saved";
}

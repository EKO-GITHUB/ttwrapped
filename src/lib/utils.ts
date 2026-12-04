import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const COLOR_TIKTOK_TEAL = "#6bc5d0";
export const COLOR_TIKTOK_RED = "#d54a63";

export const page_container = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

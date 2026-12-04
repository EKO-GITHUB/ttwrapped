"use client";

import { useSyncExternalStore } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function useReduced_Motion() {
  return useSyncExternalStore(subscribe, get_snapshot, get_server_snapshot);
}

function subscribe(on_change: () => void) {
  const media_query = window.matchMedia(REDUCED_MOTION_QUERY);
  media_query.addEventListener("change", on_change);
  return () => media_query.removeEventListener("change", on_change);
}

function get_snapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function get_server_snapshot() {
  return false;
}

"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

export default function Site_Analytics() {
  return <Analytics beforeSend={without_hash} />;
}

/** A friend's link has their numbers after the "#", and analytics must never get any. */
function without_hash(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: event.url.replace(/#.*$/, "") };
}

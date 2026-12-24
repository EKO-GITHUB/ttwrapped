"use client";

import Script from "next/script";
import { useRef, useState } from "react";
import { Ad_Unit } from "@/lib/adsense";

type Ad_Window = Window & { adsbygoogle?: Record<string, never>[] };

export default function Home_Ad({ unit }: { unit: Ad_Unit }) {
  const slot = useRef<HTMLModElement>(null);
  const requested = useRef(false);
  const [failed, set_failed] = useState(false);

  const handle_ready = () => {
    if (!slot.current || requested.current || slot.current.hasAttribute("data-adsbygoogle-status")) return;
    requested.current = true;
    try {
      const browser: Ad_Window = window;
      (browser.adsbygoogle ??= []).push({});
    } catch {
      set_failed(true);
    }
  };

  if (failed) return null;
  return (
    <div className="w-full min-w-0 has-[[data-ad-status=unfilled]]:hidden">
      <ins
        ref={slot}
        className="adsbygoogle block min-h-25 sm:min-h-24"
        data-ad-client={unit.client}
        data-ad-slot={unit.slot}
        data-ad-format="horizontal"
        data-full-width-responsive="false"
      />
      <Script
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${unit.client}`}
        crossOrigin="anonymous"
        strategy="afterInteractive"
        onReady={handle_ready}
        onError={() => set_failed(true)}
      />
    </div>
  );
}

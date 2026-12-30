"use client";

import { useEffect, useRef } from "react";
import { useLanding } from "@/components/layout/Landing_Page";
import { useTexts } from "@/i18n/Texts_Provider";
import { Ad_Shape, Ad_Units } from "@/lib/adsense";
import { cn } from "@/lib/utils";

type Ad_Window = Window & { adsbygoogle?: Record<string, never>[] };

const SHAPES = {
  banner: {
    height: "min-h-25 sm:min-h-24",
    size: "min-h-25 sm:min-h-24",
    format: { "data-ad-format": "horizontal", "data-full-width-responsive": "false" },
  },
  // In pixels, because ads don't grow with the text. 300 fit into a card from 352 pixels on.
  rectangle: { height: "min-h-[250px]", size: "mx-auto size-[250px] min-[352px]:w-[300px]", format: {} },
};

/** Keeps its place free until Google answers and gives it up when there is no ad. */
export default function Home_Ad({ shape, className }: { shape: Ad_Shape; className?: string }) {
  const { t } = useTexts();
  const landing = useLanding();
  if (!landing || landing.is_blocked) return null;

  return (
    <div
      data-ad={shape}
      className={cn("min-w-0 has-[[data-ad-status=unfilled]]:hidden", className)}
    >
      <p className="mb-1 text-center text-xs text-muted-foreground">{t("page.ad_label")}</p>
      <div className={SHAPES[shape].height}>
        {landing.ready && (
          <Ad_Slot
            units={landing.units}
            shape={shape}
          />
        )}
      </div>
    </div>
  );
}

function Ad_Slot({ units, shape }: { units: Ad_Units; shape: Ad_Shape }) {
  const is_requested = useRef(false);

  // Google's script answers one request per slot, also those from before it was loaded. `onReady` of next/script can't do
  // this: with several slots, only the first one would be told.
  useEffect(() => {
    if (is_requested.current) return;
    is_requested.current = true;
    const browser: Ad_Window = window;
    (browser.adsbygoogle ??= []).push({});
  }, []);

  return (
    <ins
      className={cn("adsbygoogle block", SHAPES[shape].size)}
      data-ad-client={units.client}
      data-ad-slot={units.slots[shape]}
      {...SHAPES[shape].format}
    />
  );
}

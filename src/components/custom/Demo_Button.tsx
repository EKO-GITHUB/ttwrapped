"use client";

import { Loader2, Sparkles } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import { cn } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";

/** Pictures the demo's story ends with. Phones show the three in the middle. */
const PICTURES = [
  { name: "feed", is_extra: true },
  { name: "hours", is_extra: false },
  { name: "card", is_extra: false },
  { name: "video_age", is_extra: false },
  { name: "likes", is_extra: true },
];

/**
 * Three items of the home page's first section. On phones, the pictures move up below the headline, so the first screen shows
 * what people get, unless a bar is there for somebody who has been here before or came through a friend.
 */
export default function Demo_Button() {
  const { t, language } = useTexts();
  const is_loading = useData_store((state) => state.is_loading);
  const load_demo_data = useData_store((state) => state.load_demo_data);

  return (
    <>
      <div className="flex w-full max-w-xs items-center gap-3 justify-self-center">
        <div className="h-px flex-1 bg-border" />
        <span className="text-center text-sm text-muted-foreground">{t("page.demo_invitation")}</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <div
        aria-hidden
        className="-mt-2 flex w-full max-w-4xl items-center justify-center gap-2 justify-self-center max-sm:max-w-[min(100%,52svh)] max-sm:group-not-has-data-bar/start:-order-1 max-sm:group-not-has-data-bar/start:mt-0 sm:gap-4"
      >
        {PICTURES.map(({ name, is_extra }) => (
          <Image
            key={name}
            src={`/story_preview/${language}/${name}.webp`}
            alt=""
            width={480}
            height={693}
            unoptimized
            loading="eager"
            className={cn(
              "h-auto w-0 min-w-0 flex-1 rounded-lg sm:rounded-xl",
              name === "card" && "flex-[1.2]",
              is_extra && "hidden md:block",
            )}
          />
        ))}
      </div>

      <div className="-mt-2 flex flex-col items-center gap-4">
        <Button
          variant="outline"
          size="lg"
          onClick={load_demo_data}
          disabled={is_loading}
          className="gap-2 pointer-coarse:h-11"
        >
          {is_loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {t("page.demo_button")}
        </Button>

        <p className="text-center text-sm text-muted-foreground">{t("page.demo_text")}</p>
      </div>
    </>
  );
}

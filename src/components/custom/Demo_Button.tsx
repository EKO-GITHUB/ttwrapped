"use client";

import { Loader2, Play, Sparkles } from "lucide-react";
import Image from "next/image";
import { private_address, useLanding } from "@/components/layout/Landing_Page";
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
  const is_demo_loading = useData_store((state) => state.is_loading && state.upload_phase === null);
  const load_demo_data = useData_store((state) => state.load_demo_data);
  const landing = useLanding();
  const handle_demo = () => {
    if (landing) window.location.assign(private_address(language) + "#demo");
    else void load_demo_data();
  };

  return (
    <>
      <div className="flex w-full max-w-xs items-center gap-3 justify-self-center">
        <div className="h-px flex-1 bg-border" />
        <span className="text-center text-sm text-muted-foreground">{t("page.demo_invitation")}</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      {/* Does the same as the button below, which is the one for keyboards and screen readers. */}
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        onClick={handle_demo}
        disabled={is_loading}
        className="group/pictures relative -mt-2 flex w-full max-w-4xl cursor-pointer items-center justify-center gap-2 justify-self-center disabled:cursor-wait max-sm:max-w-[min(100%,52svh)] max-sm:group-not-has-data-bar/start:-order-1 max-sm:group-not-has-data-bar/start:mt-0 sm:gap-4"
      >
        {PICTURES.map(({ name, is_extra }) => (
          <Image
            key={name}
            src={`/story_preview/${language}/${name}.webp`}
            alt=""
            width={480}
            height={693}
            unoptimized
            // Browsers never load a lazy picture that is hidden, as these two are on phones.
            loading={is_extra ? "lazy" : "eager"}
            // The largest picture on the first screen, which otherwise waits for the scripts.
            fetchPriority={name === "card" ? "high" : undefined}
            className={cn(
              "h-auto w-0 min-w-0 flex-1 rounded-lg sm:rounded-xl",
              name === "card" && "flex-[1.2]",
              is_extra && "hidden md:block",
            )}
          />
        ))}
        <span className="absolute inset-x-0 -bottom-3 mx-auto grid size-12 place-items-center rounded-full border-3 border-white bg-black text-white transition-transform group-hover/pictures:scale-110 motion-reduce:transition-none sm:size-14">
          {is_demo_loading ? (
            <Loader2 className="size-5 animate-spin motion-reduce:animate-none sm:size-6" />
          ) : (
            <Play className="size-5 translate-x-px fill-current sm:size-6" />
          )}
        </span>
      </button>

      <div className="-mt-2 flex flex-col items-center gap-4">
        <Button
          variant="outline"
          size="lg"
          onClick={handle_demo}
          disabled={is_loading}
          className="gap-2 pointer-coarse:h-11"
        >
          {is_demo_loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {t("page.demo_button")}
        </Button>

        <p className="text-center text-sm text-muted-foreground">{t("page.demo_text")}</p>
      </div>
    </>
  );
}

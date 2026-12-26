"use client";

import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useTexts } from "@/i18n/Texts_Provider";
import { LANGUAGES } from "@/i18n/languages";
import { INSTRUCTIONS_ID } from "@/lib/show_instructions";
import { get_tiktok_names } from "@/lib/tiktok_names";
import Home_Ad from "../Home_Ad";
import { Request_Steps } from "./Request_Steps";

/** In the order of the pictures, usage-guide-step-1.jpg and so on. */
const STEPS = [
  "page.steps_open_profile",
  "page.steps_open_menu",
  "page.steps_open_settings",
  "page.steps_open_account",
  "page.steps_open_download_page",
  "page.steps_change_format",
  "page.steps_choose_json",
  "page.steps_request",
  "page.steps_verify",
  "page.steps_requested",
  "page.steps_wait",
  "page.steps_ready",
  "page.steps_download",
  "page.steps_choose_file",
] as const;

export default function Instructions_Section() {
  const { language, t } = useTexts();
  const [selected_step, set_selected_step] = useState<number | null>(null);
  const [carousel_api, set_carousel_api] = useState<CarouselApi>();
  const [current_step, set_current_step] = useState(1);
  const touch_start_x = useRef<number | null>(null);
  const is_rtl = LANGUAGES[language].direction === "rtl";
  const tiktok_names = get_tiktok_names(t);
  const steps = STEPS.map((key, index) => {
    const description = t(key, tiktok_names);
    return {
      key,
      image: `/usage_guide/usage-guide-step-${index + 1}.jpg`,
      description,
      picture_text: t("page.steps_picture", { number: index + 1, description }),
    };
  });
  const selected = selected_step === null ? undefined : steps[selected_step];

  useEffect(() => {
    if (!carousel_api) return;

    const handle_select = () => set_current_step(carousel_api.selectedScrollSnap() + 1);
    carousel_api.on("select", handle_select);

    return () => {
      carousel_api.off("select", handle_select);
    };
  }, [carousel_api]);

  const go_to_previous = () => {
    if (selected_step !== null && selected_step > 0) {
      set_selected_step(selected_step - 1);
    }
  };

  const go_to_next = () => {
    if (selected_step !== null && selected_step < steps.length - 1) {
      set_selected_step(selected_step + 1);
    }
  };

  const handle_key_down = (event: React.KeyboardEvent) => {
    if (event.key === (is_rtl ? "ArrowRight" : "ArrowLeft")) go_to_previous();
    else if (event.key === (is_rtl ? "ArrowLeft" : "ArrowRight")) go_to_next();
  };

  const handle_touch_start = (e: React.TouchEvent) => {
    touch_start_x.current = e.touches[0]?.clientX ?? null;
  };

  const handle_touch_end = (e: React.TouchEvent) => {
    const touch_end_x = e.changedTouches[0]?.clientX;
    if (touch_start_x.current === null || touch_end_x === undefined) return;

    const diff = (touch_start_x.current - touch_end_x) * (is_rtl ? -1 : 1);
    const swipe_threshold = 50;

    if (diff > swipe_threshold) {
      go_to_next();
    } else if (diff < -swipe_threshold) {
      go_to_previous();
    }

    touch_start_x.current = null;
  };

  return (
    <section
      id={INSTRUCTIONS_ID}
      tabIndex={-1}
      // On phones, the way here stops at the ad above, which would never be seen otherwise.
      className="rounded-xl border border-border bg-card p-4 outline-none max-sm:group-has-[[data-ad=banner]_ins:not([data-ad-status=unfilled])]/home:scroll-mt-37 sm:p-6"
    >
      <h2 className="mb-6 text-xl font-semibold text-foreground">{t("page.instructions_title")}</h2>

      <Request_Steps />

      <Home_Ad
        shape="rectangle"
        is_labelled
        className="-mx-4 mt-8 sm:mx-0"
      />

      <div className="mt-8 mb-4 grid gap-1 border-t border-border pt-6">
        <h3 className="text-lg font-semibold text-foreground">{t("page.steps_title")}</h3>
        {language !== "en" && <p className="text-pretty text-muted-foreground">{t("page.steps_in_english")}</p>}
      </div>

      <Carousel
        setApi={set_carousel_api}
        aria-label={t("page.steps_label")}
        className="mx-auto w-full max-w-[220px] sm:max-w-sm"
      >
        <CarouselContent>
          {steps.map((step, index) => (
            <CarouselItem key={step.key}>
              <div className="flex flex-col items-center gap-2 p-1 sm:gap-4 sm:p-2">
                <button
                  type="button"
                  onClick={() => set_selected_step(index)}
                  className="relative aspect-[9/16] w-full max-w-[160px] cursor-pointer overflow-hidden rounded-xl border border-border bg-card shadow-lg transition-transform hover:scale-[1.02] sm:max-w-[280px] sm:rounded-2xl"
                >
                  <Image
                    src={step.image}
                    alt={step.picture_text}
                    sizes="(min-width: 640px) 280px, 160px"
                    fill
                  />
                </button>
                <div className="text-center">
                  <Step_Badge number={index + 1} />
                  <p className="mt-1 text-sm font-medium text-foreground sm:mt-2 sm:text-base">{step.description}</p>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="-start-5 cursor-pointer sm:start-0" />
        <CarouselNext className="-end-5 cursor-pointer sm:end-0" />
      </Carousel>

      <div className="mt-2 grid gap-1 text-center text-sm text-muted-foreground">
        <p
          aria-live="polite"
          className="font-medium text-foreground tabular-nums"
        >
          {t("page.steps_position", { number: current_step, total: steps.length })}
        </p>
        <p>{t("page.steps_enlarge")}</p>
      </div>

      <div className="mt-6 border-t border-border pt-4">
        <p className="mx-auto max-w-prose text-center text-sm text-pretty text-muted-foreground">
          {t("page.steps_note")}
        </p>
      </div>

      <Dialog
        open={selected_step !== null}
        onOpenChange={(open) => !open && set_selected_step(null)}
      >
        <DialogContent
          className="h-[85dvh] max-h-[90dvh] w-[95vw] max-w-[95vw] border-none p-2 sm:p-4"
          onKeyDown={handle_key_down}
          showCloseButton={true}
        >
          <VisuallyHidden>
            <DialogTitle>{selected?.picture_text}</DialogTitle>
          </VisuallyHidden>
          {selected_step !== null && selected && (
            <div
              className="flex h-full flex-col items-center justify-center gap-4"
              onTouchStart={handle_touch_start}
              onTouchEnd={handle_touch_end}
            >
              {/* A button that gets `disabled` loses the focus, and the arrow keys would stop working. */}
              <Button
                variant="secondary"
                size="icon"
                aria-label={t("page.steps_previous")}
                onClick={go_to_previous}
                aria-disabled={selected_step === 0}
                className="absolute start-2 top-1/2 z-10 size-11 -translate-y-1/2 rounded-full bg-background/90 text-foreground shadow-sm hover:bg-background aria-disabled:opacity-50 sm:start-4"
              >
                <ChevronLeft
                  aria-hidden
                  className="size-6 rtl:-scale-x-100"
                />
              </Button>

              <div className="relative h-full w-full max-w-md">
                <Image
                  src={selected.image}
                  alt={selected.picture_text}
                  sizes="(min-width: 480px) 448px, 95vw"
                  fill
                  className="object-contain"
                />
              </div>

              <Button
                variant="secondary"
                size="icon"
                aria-label={t("page.steps_next")}
                onClick={go_to_next}
                aria-disabled={selected_step === steps.length - 1}
                className="absolute end-2 top-1/2 z-10 size-11 -translate-y-1/2 rounded-full bg-background/90 text-foreground shadow-sm hover:bg-background aria-disabled:opacity-50 sm:end-4"
              >
                <ChevronRight
                  aria-hidden
                  className="size-6 rtl:-scale-x-100"
                />
              </Button>

              <div className="start-0 grid w-full justify-center justify-items-center gap-2 rounded-md bg-background/60 p-1 text-center">
                <Step_Badge number={selected_step + 1} />
                <p className="mt-2 px-4 text-sm text-foreground">{selected.description}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("page.steps_position", { number: selected_step + 1, total: steps.length })}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Step_Badge({ number }: { number: number }) {
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
      {number}
    </span>
  );
}

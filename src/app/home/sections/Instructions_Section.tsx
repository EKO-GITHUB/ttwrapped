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
import { Request_Steps } from "./Request_Steps";

const steps = [
  {
    image: "/usage_guide/usage-guide-step-1.jpg",
    description: "Open TikTok and tap Profile in the bottom right corner",
  },
  {
    image: "/usage_guide/usage-guide-step-2.jpg",
    description: "Tap the menu icon (three lines) in the top right corner",
  },
  { image: "/usage_guide/usage-guide-step-3.jpg", description: "Select 'Settings and privacy' from the menu" },
  { image: "/usage_guide/usage-guide-step-4.jpg", description: "Tap on 'Account'" },
  { image: "/usage_guide/usage-guide-step-5.jpg", description: "Tap on 'Download your data'" },
  {
    image: "/usage_guide/usage-guide-step-6.jpg",
    description: "Change the file format if it's not already set to 'JSON'",
  },
  {
    image: "/usage_guide/usage-guide-step-7.jpg",
    description: "Choose 'JSON' as the file format. TXT works too, but only in English and Dutch",
  },
  { image: "/usage_guide/usage-guide-step-8.jpg", description: "Tap 'Request data' to confirm your request" },
  {
    image: "/usage_guide/usage-guide-step-9.jpg",
    description: "TikTok may send you a confirmation email or text message with a code to verify your identity",
  },
  {
    image: "/usage_guide/usage-guide-step-10.jpg",
    description: "You'll see a confirmation that your request is being processed",
  },
  {
    image: "/usage_guide/usage-guide-step-11.jpg",
    description: "Wait for TikTok to prepare your data (often minutes, sometimes a few days)",
  },
  {
    image: "/usage_guide/usage-guide-step-12.jpg",
    description: "You'll receive a notification when your data is ready",
  },
  {
    image: "/usage_guide/usage-guide-step-13.jpg",
    description: "Go back to 'Download your data' and tap 'Download data'",
  },
  {
    image: "/usage_guide/usage-guide-step-14.jpg",
    description: "Your data is on your phone, under Downloads. Choose that ZIP file here, without unpacking it",
  },
];

export default function Instructions_Section() {
  const [selected_step, set_selected_step] = useState<number | null>(null);
  const [carousel_api, set_carousel_api] = useState<CarouselApi>();
  const [current_step, set_current_step] = useState(1);
  const touch_start_x = useRef<number | null>(null);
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
    if (event.key === "ArrowLeft") go_to_previous();
    else if (event.key === "ArrowRight") go_to_next();
  };

  const handle_touch_start = (e: React.TouchEvent) => {
    touch_start_x.current = e.touches[0]?.clientX ?? null;
  };

  const handle_touch_end = (e: React.TouchEvent) => {
    const touch_end_x = e.changedTouches[0]?.clientX;
    if (touch_start_x.current === null || touch_end_x === undefined) return;

    const diff = touch_start_x.current - touch_end_x;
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
      id="instructions"
      className="rounded-xl border border-border bg-card p-4 sm:p-6"
    >
      <h2 className="mb-6 text-xl font-semibold text-foreground">How to Get Your TikTok Data</h2>

      <Request_Steps />

      <h3 className="mt-8 mb-4 border-t border-border pt-6 text-lg font-semibold text-foreground">
        Every step in the app
      </h3>

      <Carousel
        setApi={set_carousel_api}
        aria-label="Steps to download your TikTok data"
        className="mx-auto w-full max-w-[220px] sm:max-w-sm"
      >
        <CarouselContent>
          {steps.map((step, index) => (
            <CarouselItem key={index}>
              <div className="flex flex-col items-center gap-2 p-1 sm:gap-4 sm:p-2">
                <button
                  type="button"
                  onClick={() => set_selected_step(index)}
                  className="relative aspect-[9/16] w-full max-w-[160px] cursor-pointer overflow-hidden rounded-xl border border-border bg-card shadow-lg transition-transform hover:scale-[1.02] sm:max-w-[280px] sm:rounded-2xl"
                >
                  <Image
                    src={step.image}
                    preload={index === 0}
                    alt={`Step ${index + 1}: ${step.description}`}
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
        <CarouselPrevious className="-left-5 cursor-pointer sm:left-0" />
        <CarouselNext className="-right-5 cursor-pointer sm:right-0" />
      </Carousel>

      <div className="mt-2 grid gap-1 text-center text-sm text-muted-foreground">
        <p
          aria-live="polite"
          className="font-medium text-foreground tabular-nums"
        >
          Step {current_step} of {steps.length}
        </p>
        <p>Select a step to see it larger</p>
      </div>

      <div className="mt-6 border-t border-border pt-4">
        <p className="mx-auto max-w-prose text-center text-sm text-pretty text-muted-foreground">
          Note that this process can vary depending on your device, app version and future TikTok updates. We recommend
          using careful judgment when following these steps.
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
            <DialogTitle>
              {selected_step !== null && selected
                ? `Step ${selected_step + 1}: ${selected.description}`
                : "Image preview"}
            </DialogTitle>
          </VisuallyHidden>
          {selected_step !== null && selected && (
            <div
              className="flex h-full flex-col items-center justify-center gap-4"
              onTouchStart={handle_touch_start}
              onTouchEnd={handle_touch_end}
            >
              <Button
                variant="secondary"
                size="icon"
                aria-label="Previous step"
                onClick={go_to_previous}
                disabled={selected_step === 0}
                className="absolute top-1/2 left-2 z-10 size-11 -translate-y-1/2 rounded-full bg-background/90 text-foreground shadow-sm hover:bg-background sm:left-4"
              >
                <ChevronLeft
                  aria-hidden
                  className="size-6"
                />
              </Button>

              <div className="relative h-full w-full max-w-md">
                <Image
                  src={selected.image}
                  alt={`Step ${selected_step + 1}: ${selected.description}`}
                  sizes="(min-width: 480px) 448px, 95vw"
                  fill
                  className="object-contain"
                />
              </div>

              <Button
                variant="secondary"
                size="icon"
                aria-label="Next step"
                onClick={go_to_next}
                disabled={selected_step === steps.length - 1}
                className="absolute top-1/2 right-2 z-10 size-11 -translate-y-1/2 rounded-full bg-background/90 text-foreground shadow-sm hover:bg-background sm:right-4"
              >
                <ChevronRight
                  aria-hidden
                  className="size-6"
                />
              </Button>

              <div className="left-0 grid w-full justify-center justify-items-center gap-2 rounded-md bg-background/60 p-1 text-center">
                <Step_Badge number={selected_step + 1} />
                <p className="mt-2 px-4 text-sm text-foreground">{selected.description}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {selected_step + 1} / {steps.length}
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

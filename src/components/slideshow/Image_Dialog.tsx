"use client";

import { Copy, Download, RotateCcw, Share, Text } from "lucide-react";
import { useState } from "react";
import { In_App_Browser_Hint } from "@/components/custom/In_App_Browser_Hint";
import { Card_Switches } from "@/components/slideshow/Card_Switches";
import {
  Share_Result,
  can_copy_images,
  can_share_images,
  copy_image,
  copy_text,
  save_image,
  share_image,
} from "@/components/slideshow/share_image";
import { Image_Target, describe_story_image, get_image_name } from "@/components/slideshow/story_images";
import { useImage_Context, useStory_Image } from "@/components/slideshow/useStory_Image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useReturn_Focus } from "@/hooks/useReturn_Focus";
import { t } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { Story_Stats } from "@/stores/story/story_types";

type Image_Dialog_Props = { target: Image_Target | null; stats: Story_Stats; on_close: () => void };

export const SHARE_MESSAGES: Record<Share_Result, string> = {
  shared: "",
  cancelled: "",
  copied: t("cards.copied"),
  saved: t("cards.download_started"),
  maybe_saved: t("cards.image_maybe_saved"),
  failed: t("cards.image_share_failed"),
};

/** Shows an image as it will be sent, with everything that can be done with it. */
export function Image_Dialog({ target, stats, on_close }: Image_Dialog_Props) {
  const return_focus = useReturn_Focus();

  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => !open && on_close()}
    >
      <DialogContent
        {...return_focus}
        overlayClassName="z-[70]"
        className="z-[70] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl"
      >
        {target && (
          <Image_Actions
            target={target}
            stats={stats}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Image_Actions({ target, stats }: { target: Image_Target; stats: Story_Stats }) {
  const [message, set_message] = useState("");
  const context = useImage_Context(stats);
  const { image, is_current, did_fail, retry } = useStory_Image(target, context);
  const is_card = target.type === "card";
  const description = describe_story_image(target, context);
  const file_name = get_image_name(target);
  const can_share = can_share_images();
  const is_busy = !is_current;

  const run = async (action: (blob: Blob) => Share_Result | Promise<Share_Result>) => {
    if (!image || is_busy) return;
    set_message(SHARE_MESSAGES[await action(image.blob)]);
  };

  const button_props = {
    type: "button",
    size: "lg",
    "aria-disabled": is_busy,
    "aria-busy": is_busy && !did_fail,
    className: "h-12 w-full text-base",
  } as const;

  return (
    <div className="grid gap-5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
      <div
        className={cn(
          "sm:sticky sm:top-0 sm:self-start",
          is_card && "sticky -top-6 z-10 -mx-6 -mt-6 border-b bg-background py-4 sm:m-0 sm:border-0 sm:p-0",
        )}
      >
        <div
          className={cn(
            "mx-auto aspect-[9/16] min-w-36 overflow-hidden rounded-xl bg-muted sm:w-full",
            is_card ? "w-[min(60%,calc(42dvh*9/16))]" : "w-[min(100%,calc((100dvh-24rem)*9/16))]",
          )}
        >
          {image && (
            <img
              src={image.url}
              alt={description}
              className="size-full"
            />
          )}
        </div>
      </div>
      <div className="grid content-start gap-3">
        <DialogHeader className="pe-8 text-start">
          <DialogTitle>{is_card ? t("cards.image_title_card") : t("cards.image_title_picture")}</DialogTitle>
          <DialogDescription role="status">
            {did_fail ? t("cards.image_not_drawn") : message || t("cards.image_text")}
          </DialogDescription>
        </DialogHeader>
        {did_fail && (
          <Button
            type="button"
            size="lg"
            onClick={retry}
            className="h-12 w-full text-base"
          >
            <RotateCcw aria-hidden="true" />
            {t("cards.try_again")}
          </Button>
        )}
        {can_share && (
          <Button
            {...button_props}
            onClick={() => void run((blob) => share_image(blob, file_name))}
          >
            <Share aria-hidden="true" />
            {t("cards.share")}
          </Button>
        )}
        {is_card && (
          <Card_Switches
            kind={target.kind}
            context={context}
          />
        )}
        <Button
          {...button_props}
          variant={can_share ? "outline" : "default"}
          onClick={() => void run((blob) => save_image(blob, file_name))}
        >
          <Download aria-hidden="true" />
          {t("cards.image_save")}
        </Button>
        {can_copy_images() && (
          <Button
            {...button_props}
            variant="outline"
            onClick={() => void run(copy_image)}
          >
            <Copy aria-hidden="true" />
            {t("cards.image_copy")}
          </Button>
        )}
        <Button
          {...button_props}
          variant="ghost"
          onClick={() => void run(() => copy_text(description))}
        >
          <Text
            aria-hidden="true"
            className="rtl:-scale-x-100"
          />
          {t("cards.image_copy_description")}
        </Button>
        <In_App_Browser_Hint />
      </div>
    </div>
  );
}

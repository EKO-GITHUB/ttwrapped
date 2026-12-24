"use client";

import { CheckCircle2, LoaderCircle, MessageCircle, Paperclip, X } from "lucide-react";
import { ChangeEvent, SubmitEvent, useRef, useState } from "react";
import { useLanding } from "@/components/layout/Landing_Page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useTexts } from "@/i18n/Texts_Provider";
import { MAX_IMAGE_LENGTH, MAX_MESSAGE } from "@/lib/feedback/limits";
import { cn } from "@/lib/utils";

export function Feedback({ after_story = false }: { after_story?: boolean }) {
  const { t } = useTexts();
  if (useLanding()) return null;
  if (process.env.FEEDBACK_MODE !== "live" && process.env.FEEDBACK_MODE !== "dry_run") return null;
  return (
    <Dialog>
      <DialogTrigger
        className={cn(
          "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-sm text-start underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2",
          after_story && "font-medium",
        )}
      >
        <MessageCircle
          aria-hidden
          className="size-4 shrink-0"
        />
        {after_story ? t("page.feedback_question") : t("page.feedback")}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] grid-cols-1 gap-3 overflow-y-auto overscroll-contain p-4 text-foreground sm:p-6">
        <DialogTitle className="pe-8 text-xl">{t("page.feedback")}</DialogTitle>
        <Feedback_Form />
      </DialogContent>
    </Dialog>
  );
}

type Status = "ready" | "reading" | "sending" | "sent" | "dry_run" | "image" | "error";

function Feedback_Form() {
  const { t } = useTexts();
  const [message, set_message] = useState("");
  const [reply, set_reply] = useState(false);
  const [image, set_image] = useState<string>();
  const [status, set_status] = useState<Status>("ready");
  const file_ref = useRef<HTMLInputElement>(null);
  const busy = status === "reading" || status === "sending";

  const handle_image = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    set_status("reading");
    try {
      set_image(await prepare_image(file));
      set_status("ready");
    } catch {
      set_status("image");
    }
  };

  const handle_submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !message.trim()) return;
    const data = new FormData(event.currentTarget);
    set_status("sending");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({
          message: message.trim(),
          email: reply ? data.get("email") : undefined,
          image,
          website: data.get("website"),
        }),
      });
      const { result } = await response.json();
      if (response.ok && (result === "sent" || result === "dry_run")) {
        set_status(result);
      } else if (result === "image") {
        set_image(undefined);
        set_status("image");
      } else {
        set_status("error");
      }
    } catch {
      set_status("error");
    }
  };

  if (status === "sent" || status === "dry_run") {
    return (
      <>
        <DialogDescription
          ref={(element) => element?.focus()}
          tabIndex={-1}
          role="status"
          className="flex items-center gap-2 text-base text-foreground outline-none"
        >
          <CheckCircle2
            aria-hidden
            className="size-5 shrink-0 text-success"
          />
          {status === "sent" ? t("page.feedback_sent") : t("page.feedback_test")}
        </DialogDescription>
        <DialogClose asChild>
          <Button className="min-h-11 justify-self-end">{t("page.close")}</Button>
        </DialogClose>
      </>
    );
  }

  return (
    <form
      onSubmit={handle_submit}
      className="grid grid-cols-1 gap-3"
    >
      <label className="grid gap-1 font-medium">
        {t("page.feedback_question")}
        <textarea
          required
          dir="auto"
          rows={3}
          maxLength={MAX_MESSAGE}
          value={message}
          onChange={(event) => set_message(event.target.value)}
          readOnly={busy}
          className="w-full resize-y rounded-md border border-input p-3 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      </label>
      <DialogDescription>{t("page.feedback_privacy")}</DialogDescription>
      {image && (
        <p
          role="status"
          className="text-sm font-medium"
        >
          {t("page.feedback_image_privacy")}
        </p>
      )}
      <input
        hidden
        name="website"
        autoComplete="off"
      />
      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-primary"
            checked={reply}
            disabled={busy}
            onChange={(event) => set_reply(event.target.checked)}
          />
          {t("page.feedback_reply")}
        </label>
        {reply && (
          <Input
            type="email"
            name="email"
            required
            dir="ltr"
            autoComplete="email"
            aria-label={t("page.feedback_reply")}
            maxLength={254}
            readOnly={busy}
            className="min-h-11 md:text-base"
          />
        )}
      </div>
      <input
        hidden
        ref={file_ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handle_image}
      />
      {image && (
        <div className="flex items-start gap-2">
          <img
            alt={t("page.feedback_image")}
            src={`data:image/jpeg;base64,${image}`}
            className="max-h-40 min-w-0 rounded-md object-contain"
          />
          <Button
            type="button"
            variant="outline"
            className="size-11"
            disabled={busy}
            aria-label={t("page.feedback_remove")}
            onClick={() => set_image(undefined)}
          >
            <X aria-hidden />
          </Button>
        </div>
      )}
      {(status === "error" || status === "image") && (
        <p
          role="alert"
          className="text-destructive-subtle-foreground"
        >
          {status === "image" ? t("page.feedback_image_error") : t("page.feedback_error")}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!image && (
          <Button
            variant="ghost"
            type="button"
            disabled={busy}
            onClick={() => file_ref.current?.click()}
            className="-ms-3 h-auto min-h-11 max-w-full whitespace-normal"
          >
            <Paperclip aria-hidden />
            {t("page.feedback_image")}
          </Button>
        )}
        <Button
          type="submit"
          className="ms-auto h-auto min-h-11 max-w-full whitespace-normal"
          disabled={busy || !message.trim()}
          aria-busy={busy}
        >
          {busy && (
            <LoaderCircle
              aria-hidden
              className="motion-safe:animate-spin"
            />
          )}
          {t("page.feedback_send")}
        </Button>
      </div>
    </form>
  );
}

// Only a still frame leaves the browser. The original file, its name and metadata stay here.
async function prepare_image(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error();
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context || Math.min(canvas.width, canvas.height) < 80) throw new Error();
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
    if (!image || image.length > MAX_IMAGE_LENGTH) throw new Error();
    return image;
  } finally {
    bitmap.close();
  }
}

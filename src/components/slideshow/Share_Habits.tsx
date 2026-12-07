"use client";

import { ReactNode, useRef, useState } from "react";
import { Story_Button } from "@/components/slideshow/Story_Button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { t, t_rich } from "@/i18n/texts";
import { describe_step, get_scale_label } from "@/lib/habit_counts/describe_step";
import { Habit_Share, MIN_PEOPLE, SCALE_IDS } from "@/lib/habit_counts/scales";
import { Share_Outcome, is_shared, is_sharing_enabled } from "@/lib/habit_counts/share_habits";
import { HABIT_TOTALS } from "@/stores/story/compare_habits";
import { useData_store } from "@/stores/useData_store";

/** Asks for the numbers the bars of the scroll title can be compared with. Nothing is sent before the dialog says what. */
export function Share_Habits() {
  const [is_open, set_is_open] = useState(false);
  const button_ref = useRef<HTMLButtonElement>(null);
  const thanks_ref = useRef<HTMLParagraphElement>(null);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const outcome = useData_store((state) => state.habit_share_outcome);
  const steps = useData_store((state) => state.habit_steps);
  if (!steps || is_demo_mode || !is_sharing_enabled()) return null;

  return (
    <section
      aria-labelledby="habits-heading"
      className="grid gap-4 rounded-2xl border-3 border-black bg-white p-5"
    >
      <h2
        id="habits-heading"
        className="text-xl font-extrabold"
      >
        {t("cards.share_habits_heading")}
      </h2>
      {is_shared(outcome) ? (
        <p
          ref={thanks_ref}
          tabIndex={-1}
          className="font-medium outline-none"
        >
          {describe_outcome(outcome)}
        </p>
      ) : (
        <div className="grid justify-items-start gap-4">
          <p className="max-w-[65ch]">{describe_request()}</p>
          <Story_Button
            ref={button_ref}
            aria-haspopup="dialog"
            onClick={() => set_is_open(true)}
          >
            {t("cards.share_habits_open")}
          </Story_Button>
        </div>
      )}
      <Share_Dialog
        share={{ steps }}
        is_open={is_open}
        on_close={() => set_is_open(false)}
        on_closed={() => (button_ref.current ?? thanks_ref.current)?.focus()}
      />
    </section>
  );
}

type Share_Dialog_Props = { share: Habit_Share; is_open: boolean; on_close: () => void; on_closed: () => void };

function Share_Dialog({ share, is_open, on_close, on_closed }: Share_Dialog_Props) {
  const content_ref = useRef<HTMLDivElement>(null);
  const outcome = useData_store((state) => state.habit_share_outcome);
  const share_habits = useData_store((state) => state.share_habits);
  const is_sending = outcome === "sending";

  const handle_open_focus = (event: Event) => {
    event.preventDefault();
    content_ref.current?.focus();
  };

  // The button that opened the dialog is gone once somebody has shared.
  const handle_close_focus = (event: Event) => {
    event.preventDefault();
    on_closed();
  };

  const handle_share = () => {
    content_ref.current?.focus({ preventScroll: true });
    void share_habits(share);
  };

  return (
    <Dialog
      open={is_open}
      onOpenChange={(open) => !open && !is_sending && on_close()}
    >
      <DialogContent
        ref={content_ref}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto outline-none sm:max-w-xl"
        onOpenAutoFocus={handle_open_focus}
        onCloseAutoFocus={handle_close_focus}
      >
        <DialogHeader className="pe-8 text-start">
          <DialogTitle>{t("cards.share_habits_title")}</DialogTitle>
          <DialogDescription className="text-base/7">{t("cards.share_habits_lines")}</DialogDescription>
        </DialogHeader>

        <dl className="grid gap-1 rounded-md bg-muted p-3 text-sm">
          {SCALE_IDS.map((id) => {
            const step = share.steps[id];
            return (
              step !== undefined && (
                <div
                  key={id}
                  className="flex flex-wrap justify-between gap-x-4"
                >
                  <dt>{get_scale_label(id)}</dt>
                  <dd className="font-medium">{describe_step(id, step)}</dd>
                </div>
              )
            );
          })}
        </dl>

        <div className="grid gap-3 text-base/7 text-muted-foreground">
          <p>{t_rich("cards.share_habits_never_sent", { strong: render_topic })}</p>
          <p>{t_rich("cards.share_habits_kept", { strong: render_topic, people: MIN_PEOPLE })}</p>
          <p>{t("cards.share_habits_host")}</p>
          <p>{t("cards.share_habits_once")}</p>
        </div>

        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-sm font-medium outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
            {t("reports.dialog_exact_data")}
          </summary>
          <p className="mt-2 text-muted-foreground">{t("cards.share_habits_exact_data")}</p>
          <pre
            lang="en"
            dir="ltr"
            className="mt-2 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs"
          >
            {JSON.stringify(share, null, 2)}
          </pre>
        </details>

        <p
          role="status"
          className="font-medium empty:hidden"
        >
          {describe_outcome(outcome)}
        </p>
        {is_shared(outcome) ? (
          <DialogClose asChild>
            <Button variant="outline">{t("reports.dialog_close")}</Button>
          </DialogClose>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <DialogClose asChild>
              <Button
                variant="outline"
                aria-disabled={is_sending}
              >
                {t("cards.share_habits_decline")}
              </Button>
            </DialogClose>
            <Button
              variant="outline"
              aria-disabled={is_sending}
              onClick={handle_share}
            >
              {t("cards.share_habits_confirm")}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function describe_request() {
  const { people, counts } = HABIT_TOTALS;
  return counts ? t("cards.share_habits_text_compared", { people }) : t("cards.share_habits_text");
}

function describe_outcome(outcome: Share_Outcome | "sending" | null) {
  if (!outcome) return null;
  return outcome === "network_error" ? t("reports.status_network_error") : t(`cards.share_habits_${outcome}`);
}

function render_topic(children: ReactNode) {
  return <strong className="text-foreground">{children}</strong>;
}

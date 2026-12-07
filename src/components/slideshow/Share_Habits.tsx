"use client";

import { useRef, useState } from "react";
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
import { format_count } from "@/lib/format";
import { Habit_Share, MIN_PEOPLE, SCALES, SCALE_IDS, SCALE_VERSION, describe_step } from "@/lib/habit_counts/scales";
import { Share_Outcome, is_shared, is_sharing_enabled } from "@/lib/habit_counts/share_habits";
import { HABIT_TOTALS } from "@/stores/story/compare_habits";
import { get_habit_steps } from "@/stores/story/habit_values";
import { Story_Stats } from "@/stores/story/story_types";
import { useData_store } from "@/stores/useData_store";

const MESSAGES: Record<Share_Outcome | "sending", string> = {
  sending: "Sharing…",
  counted: "Thanks, you're counted.",
  dry_run: "Test mode: nothing was saved.",
  full: "Enough people shared today. Please try again tomorrow.",
  unavailable: "Sharing doesn't work right now. Please try again later.",
  network_error: "Couldn't reach the server (an ad blocker may be blocking it).",
};

/** Asks for the numbers the bars of the scroll title can be compared with. Nothing is sent before the dialog says what. */
export function Share_Habits({ stats }: { stats: Story_Stats }) {
  const [is_open, set_is_open] = useState(false);
  const button_ref = useRef<HTMLButtonElement>(null);
  const thanks_ref = useRef<HTMLParagraphElement>(null);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const outcome = useData_store((state) => state.habit_share_outcome);
  const steps = is_demo_mode || !is_sharing_enabled() ? null : get_habit_steps(stats);
  if (!steps) return null;

  return (
    <section
      aria-labelledby="habits-heading"
      className="grid gap-4 rounded-2xl border-3 border-black bg-white p-5"
    >
      <h2
        id="habits-heading"
        className="text-xl font-extrabold"
      >
        Do others go further?
      </h2>
      {is_shared(outcome) ? (
        <p
          ref={thanks_ref}
          tabIndex={-1}
          className="font-medium outline-none"
        >
          {outcome && MESSAGES[outcome]}
        </p>
      ) : (
        <div className="grid justify-items-start gap-4">
          <p className="max-w-[65ch]">{describe_request()}</p>
          <Story_Button
            ref={button_ref}
            aria-haspopup="dialog"
            onClick={() => set_is_open(true)}
          >
            See what I&apos;d share
          </Story_Button>
        </div>
      )}
      <Share_Dialog
        share={{ v: SCALE_VERSION, steps }}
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
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>Share how far you go?</DialogTitle>
          <DialogDescription className="text-base/7">
            TTWrapped would count you once on each of these lines:
          </DialogDescription>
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
                  <dt>{SCALES[id].label}</dt>
                  <dd className="font-medium">{describe_step(id, step)}</dd>
                </div>
              )
            );
          })}
        </dl>

        <div className="grid gap-3 text-base/7 text-muted-foreground">
          <p>
            <strong className="text-foreground">Never sent:</strong> your exact numbers, your username, dates, videos,
            search terms or anything you wrote.
          </p>
          <p>
            <strong className="text-foreground">What&apos;s kept:</strong> how many people are in each range. Your lines
            arrive together, but they are counted one by one and never saved together. Once {format_count(MIN_PEOPLE)}{" "}
            people are counted on every line, the totals are published with TTWrapped&apos;s code. Nobody can tell which
            part of them is you, so we can&apos;t take you out again.
          </p>
          <p>
            As with loading any page, our host Vercel receives your IP address and browser type, which its request logs
            keep only briefly. We don&apos;t save them with the counts.
          </p>
          <p>
            Please share only once, also when you open a newer file later. TTWrapped doesn&apos;t remember who has
            shared.
          </p>
        </div>

        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-sm font-medium outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
            Exact data that will be sent
          </summary>
          <p className="mt-2 text-muted-foreground">Every number is the range you are in, counted from 0.</p>
          <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
            {JSON.stringify(share, null, 2)}
          </pre>
        </details>

        <p
          role="status"
          className="font-medium empty:hidden"
        >
          {outcome && MESSAGES[outcome]}
        </p>
        {is_shared(outcome) ? (
          <DialogClose asChild>
            <Button variant="outline">Close</Button>
          </DialogClose>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <DialogClose asChild>
              <Button
                variant="outline"
                aria-disabled={is_sending}
              >
                Don&apos;t share
              </Button>
            </DialogClose>
            <Button
              variant="outline"
              aria-disabled={is_sending}
              onClick={handle_share}
            >
              Share
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function describe_request() {
  const { people, counts } = HABIT_TOTALS;
  return counts
    ? `The bars of the scroll title compare you with ${format_count(people)} people who shared how far they go with each habit. The more people share, the better it fits.`
    : "TTWrapped can't tell yet. Once enough people have shared how far they go with each habit, as rough ranges and without their name, the bars of the scroll title can compare them.";
}

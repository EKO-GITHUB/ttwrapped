"use client";

import { CalendarPlus, ExternalLink } from "lucide-react";
import { ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Reminder_Wait, create_reminder } from "@/lib/create_reminder";
import { DOWNLOAD_PAGE, remember_file_request } from "@/lib/file_request";
import { save_file } from "@/lib/save_file";

const REMINDERS: { label: string; wait: Reminder_Wait }[] = [
  { label: "In an hour", wait: { hours: 1 } },
  { label: "Tomorrow", wait: { days: 1 } },
  { label: "In 3 days", wait: { days: 3 } },
];

/** The short way to the export, for everyone who doesn't need a picture of every screen. */
export function Request_Steps() {
  const [did_save, set_did_save] = useState(false);

  const handle_remind = (wait: Reminder_Wait) => {
    save_file(create_reminder(new Date(), wait), "tiktok-file.ics");
    remember_file_request();
    set_did_save(true);
  };

  return (
    <ol className="grid gap-6">
      <Step
        number={1}
        title="Open TikTok's download page"
      >
        <p>
          On a phone, open the TikTok app: Profile, the menu, Settings and privacy, Account, Download your data. The
          pictures below show every step. In a browser, log in to TikTok first, or its page won&apos;t open.
        </p>
        <Button
          asChild
          className="h-auto min-h-11 max-w-full whitespace-normal"
        >
          <a
            href={DOWNLOAD_PAGE}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => remember_file_request()}
          >
            Go to TikTok
            <ExternalLink aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
      </Step>
      <Step
        number={2}
        title="Request all data as JSON"
      >
        <p>
          Choose all data, pick JSON as the file format and tap “Request data”. TXT works too, but only in English and
          Dutch.
        </p>
      </Step>
      <Step
        number={3}
        title="Come back when it's ready"
      >
        <p>
          It often takes minutes, sometimes a few days. Download the file on the same page within 4 days, then choose it
          here as it is. A phone puts it under Downloads: in the Files app on an iPhone, in Files or My Files on
          Android.
        </p>
        <p
          role="status"
          className="font-medium text-foreground empty:hidden"
        >
          {did_save && "Open the downloaded file to add it to your calendar."}
        </p>
        <div
          role="group"
          aria-labelledby="remind-me"
          className="flex flex-wrap items-center gap-2"
        >
          <span
            id="remind-me"
            className="mr-1 inline-flex items-center gap-2"
          >
            <CalendarPlus
              aria-hidden
              className="size-5 shrink-0"
            />
            Remind me
          </span>
          {REMINDERS.map(({ label, wait }) => (
            <Button
              key={label}
              variant="outline"
              onClick={() => handle_remind(wait)}
              className="h-11"
            >
              {label}
            </Button>
          ))}
        </div>
      </Step>
      <Step
        number={4}
        title="Keep your old files"
      >
        <p>
          TikTok often leaves out videos from more than half a year ago. If you have an older export, choose both files
          together and TTWrapped joins them.
        </p>
      </Step>
    </ol>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-full bg-primary font-bold text-primary-foreground"
      >
        {number}
      </span>
      <div className="grid min-w-0 grid-cols-1 justify-items-start gap-2 text-base text-pretty text-muted-foreground">
        <h3 className="text-lg/8 font-semibold text-foreground">{title}</h3>
        {children}
      </div>
    </li>
  );
}

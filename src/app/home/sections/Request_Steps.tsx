"use client";

import { CalendarPlus, ExternalLink } from "lucide-react";
import { ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import type { Text_Key } from "@/i18n/messages";
import { Reminder_Wait, create_reminder } from "@/lib/create_reminder";
import { DOWNLOAD_PAGE, remember_file_request } from "@/lib/file_request";
import { save_file } from "@/lib/save_file";
import { get_tiktok_names } from "@/lib/tiktok_names";
import { useData_store } from "@/stores/useData_store";

const REMINDERS: { label: Text_Key<"page">; wait: Reminder_Wait }[] = [
  { label: "page.remind_in_an_hour", wait: { hours: 1 } },
  { label: "page.remind_tomorrow", wait: { days: 1 } },
  { label: "page.remind_in_3_days", wait: { days: 3 } },
];

/** The short way to the export, for everyone who doesn't need a picture of every screen. */
export function Request_Steps() {
  const { t } = useTexts();
  const tiktok_names = get_tiktok_names(t);
  const friend = useData_store((state) => state.friend);
  const [did_save, set_did_save] = useState(false);

  const handle_remind = (wait: Reminder_Wait) => {
    save_file(create_reminder(new Date(), wait, friend), "tiktok-file.ics");
    remember_file_request();
    set_did_save(true);
  };

  return (
    <ol className="grid gap-6">
      <Step
        number={1}
        title={t("page.instructions_open_title")}
      >
        <p>{t("page.instructions_open_text", tiktok_names)}</p>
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
            {t("page.instructions_open_button")}
            <ExternalLink aria-hidden />
            <span className="sr-only">{t("page.opens_in_new_tab")}</span>
          </a>
        </Button>
      </Step>
      <Step
        number={2}
        title={t("page.instructions_request_title")}
      >
        <p>{t("page.instructions_request_text", tiktok_names)}</p>
      </Step>
      <Step
        number={3}
        title={t("page.instructions_return_title")}
      >
        <p>{t("page.instructions_return_text")}</p>
        <p
          role="status"
          className="font-medium text-foreground empty:hidden"
        >
          {did_save && t("page.remind_saved")}
        </p>
        <div
          role="group"
          aria-labelledby="remind-me"
          className="flex flex-wrap items-center gap-2"
        >
          <span
            id="remind-me"
            className="me-1 inline-flex items-center gap-2"
          >
            <CalendarPlus
              aria-hidden
              className="size-5 shrink-0"
            />
            {t("page.remind_me")}
          </span>
          {REMINDERS.map(({ label, wait }) => (
            <Button
              key={label}
              variant="outline"
              onClick={() => handle_remind(wait)}
              className="h-11"
            >
              {t(label)}
            </Button>
          ))}
        </div>
      </Step>
      <Step
        number={4}
        title={t("page.instructions_keep_title")}
      >
        <p>{t("page.instructions_keep_text")}</p>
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

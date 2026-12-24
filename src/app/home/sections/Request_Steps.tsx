"use client";

import { CalendarPlus, Check, ExternalLink, FileUp } from "lucide-react";
import { ChangeEvent, ReactNode, useRef, useState } from "react";
import { TikTok_Path } from "@/components/custom/TikTok_Path";
import { private_address, useLanding } from "@/components/layout/Landing_Page";
import { Button } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import type { Text_Key } from "@/i18n/messages";
import { list_input_files } from "@/lib/chosen_files";
import { Reminder_Wait, create_reminder } from "@/lib/create_reminder";
import { DOWNLOAD_PAGE, remember_file_request } from "@/lib/file_request";
import { format_weekday_date } from "@/lib/format";
import { save_file } from "@/lib/save_file";
import { INSTRUCTIONS_ID } from "@/lib/show_instructions";
import { get_tiktok_names } from "@/lib/tiktok_names";
import { useData_store } from "@/stores/useData_store";

const REMINDERS: { label: Text_Key<"page">; wait: Reminder_Wait }[] = [
  { label: "page.remind_in_an_hour", wait: { hours: 1 } },
  { label: "page.remind_tomorrow", wait: { days: 1 } },
  { label: "page.remind_in_3_days", wait: { days: 3 } },
];

/** The short way to the export, for everyone who doesn't need a picture of every screen. */
export function Request_Steps() {
  const { t, language } = useTexts();
  const landing = useLanding();
  const tiktok_names = get_tiktok_names(t);
  const friend = useData_store((state) => state.friend);
  const is_loading = useData_store((state) => state.is_loading);
  const handle_file_load = useData_store((state) => state.handle_file_load);
  const [requested_at, set_requested_at] = useState<number | null>(null);
  const [did_save, set_did_save] = useState(false);
  const input_ref = useRef<HTMLInputElement>(null);

  const handle_requested = () => {
    const now = Date.now();
    remember_file_request(now);
    set_requested_at(now);
    leave_instructions_out_of_address();
  };

  const handle_remind = (wait: Reminder_Wait) => {
    save_file(create_reminder(new Date(), wait, friend), "tiktok-file.ics");
    remember_file_request();
    set_did_save(true);
  };

  const handle_input_change = (event: ChangeEvent<HTMLInputElement>) => {
    void handle_file_load(list_input_files(event.target));
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <ol className="grid grid-cols-1 gap-6">
        <Step
          number={1}
          title={t("page.instructions_request_title")}
        >
          <p>{t("page.instructions_path")}</p>
          <TikTok_Path goal="request" />
          {/* On a phone that isn't logged in, this address leads to TikTok's video feed, so the app comes first there. */}
          <div className="grid justify-items-start gap-2 pointer-coarse:order-last">
            <p>{t("page.instructions_website")}</p>
            <Button
              asChild
              className="h-auto min-h-11 max-w-full whitespace-normal pointer-coarse:bg-transparent pointer-coarse:px-0 pointer-coarse:text-primary pointer-coarse:underline pointer-coarse:underline-offset-4 pointer-coarse:has-[>svg]:px-0"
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
          </div>
          <p>{t("page.instructions_request_text", tiktok_names)}</p>
          <Button
            variant="outline"
            onClick={handle_requested}
            className="h-auto min-h-11 max-w-full whitespace-normal text-foreground pointer-coarse:border-transparent pointer-coarse:bg-primary pointer-coarse:text-primary-foreground"
          >
            {requested_at !== null && <Check aria-hidden />}
            {t("page.instructions_requested")}
          </Button>
          <p
            role="status"
            className="font-medium text-foreground empty:hidden"
          >
            {requested_at !== null && t("page.request_bar_text", { date: format_weekday_date(requested_at) })}
          </p>
        </Step>
        <Step
          number={2}
          title={t("page.instructions_return_title")}
        >
          <p>{t("page.instructions_return_text", tiktok_names)}</p>
          {landing ? (
            <Button
              asChild
              variant="outline"
              className="h-auto min-h-11 max-w-full whitespace-normal text-foreground"
            >
              <a href={private_address(language)}>{t("page.open_analyzer")}</a>
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => input_ref.current?.click()}
                disabled={is_loading}
                className="h-auto min-h-11 max-w-full whitespace-normal text-foreground"
              >
                <FileUp aria-hidden />
                {t("page.choose_file")}
              </Button>
              <input
                ref={input_ref}
                type="file"
                accept=".zip,.json,.txt"
                multiple
                onChange={handle_input_change}
                className="hidden"
              />
            </>
          )}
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
                className="h-auto min-h-11 max-w-full whitespace-normal"
              >
                {t(label)}
              </Button>
            ))}
          </div>
        </Step>
      </ol>
      <div className="grid gap-1 rounded-lg bg-muted p-4 text-base text-pretty text-muted-foreground">
        <h3 className="font-semibold text-foreground">{t("page.instructions_keep_title")}</h3>
        <p>{t("page.instructions_keep_text")}</p>
      </div>
    </div>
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
      <div className="grid min-w-0 grid-cols-1 justify-items-start gap-3 text-base text-pretty text-muted-foreground">
        <h3 className="text-lg/8 font-semibold text-foreground">{title}</h3>
        {children}
      </div>
    </li>
  );
}

/** So that the address the browser remembers opens the top of the page, where it asks whether the file is ready. */
function leave_instructions_out_of_address() {
  if (window.location.hash !== `#${INSTRUCTIONS_ID}`) return;
  window.history.replaceState(window.history.state, "", window.location.pathname);
}

"use client";

import { Loader2, Upload } from "lucide-react";
import React, { MouseEvent, useEffect, useId, useRef, useState } from "react";
import { private_address, useLanding } from "@/components/layout/Landing_Page";
import { buttonVariants } from "@/components/ui/button";
import { useTexts } from "@/i18n/Texts_Provider";
import type { Text_Key } from "@/i18n/messages";
import { list_dropped_files, list_input_files } from "@/lib/chosen_files";
import { INSTRUCTIONS_ID, show_instructions } from "@/lib/show_instructions";
import { get_tiktok_names } from "@/lib/tiktok_names";
import { cn } from "@/lib/utils";
import type { Chosen_File, Upload_Phase } from "@/stores/types";
import { useData_store } from "@/stores/useData_store";

export default function File_Upload() {
  const { t, language } = useTexts();
  if (!useLanding()) return <File_Picker />;

  return (
    <div className="mx-auto grid w-full max-w-md gap-3 text-center">
      <Get_File_Link is_button />
      <a
        href={private_address(language)}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-auto min-h-12 text-base whitespace-normal sm:bg-primary sm:text-primary-foreground sm:hover:bg-primary-hover sm:hover:text-primary-foreground",
        )}
      >
        {t("page.open_analyzer")}
      </a>
      <p className="text-sm text-pretty text-muted-foreground">{t("page.private_analysis")}</p>
      <Get_File_Link />
    </div>
  );
}

function File_Picker() {
  const { t } = useTexts();
  const [is_dragging, set_is_dragging] = useState(false);
  const [file_name, set_file_name] = useState<string | null>(null);
  const input_id = useId();
  const title_id = useId();
  const choose_id = useId();
  const hint_id = useId();
  const label_ref = useRef<HTMLLabelElement>(null);

  const is_loading = useData_store((state) => state.is_loading);
  const upload_phase = useData_store((state) => state.upload_phase);
  const handle_file_load = useData_store((state) => state.handle_file_load);

  const phase_text = get_phase_text(upload_phase, file_name);
  // Not while the demo is loading.
  const is_reading = phase_text !== null;

  // A file can be chosen further down the page too.
  useEffect(() => {
    if (is_reading) label_ref.current?.scrollIntoView({ block: "nearest" });
  }, [is_reading]);

  const name_files = (files: Chosen_File[]) => {
    const [first] = files;
    set_file_name(files.length > 1 ? t("page.upload_file_count", { count: files.length }) : (first?.file.name ?? null));
  };

  const handle_drag_over = (e: React.DragEvent) => {
    e.preventDefault();
    if (is_loading) {
      e.dataTransfer.dropEffect = "none";
      return;
    }
    set_is_dragging(true);
  };

  const handle_drag_leave = (e: React.DragEvent<HTMLLabelElement>) => {
    if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return;
    set_is_dragging(false);
  };

  const handle_drop = (e: React.DragEvent) => {
    e.preventDefault();
    set_is_dragging(false);
    if (is_loading || !e.dataTransfer.types.includes("Files")) return;

    const files = list_dropped_files(e.dataTransfer);
    set_file_name(null);
    void files.then(name_files, () => {});
    void handle_file_load(files);
  };

  const handle_input_change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = list_input_files(e.target);
    name_files(files);
    void handle_file_load(files);
  };

  return (
    <div className="grid gap-3">
      {!is_reading && <Get_File_Link is_button />}

      <label
        ref={label_ref}
        htmlFor={input_id}
        data-dragging={is_dragging}
        aria-busy={is_loading}
        onDragOver={handle_drag_over}
        onDragLeave={handle_drag_leave}
        onDrop={handle_drop}
        className={cn(
          "relative flex flex-col items-center rounded-xl border-dashed border-input text-center transition-colors duration-150",
          "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-solid",
          is_reading
            ? "cursor-wait gap-4 border-2 bg-muted p-6 sm:p-8"
            : "cursor-pointer gap-3 data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/5 sm:gap-4 sm:border-2 sm:bg-card sm:p-8 sm:hover:border-muted-foreground sm:hover:bg-muted",
        )}
      >
        {is_reading ? (
          <Loader2
            aria-hidden
            className="size-12 animate-spin text-muted-foreground motion-reduce:animate-none"
          />
        ) : (
          <Upload
            aria-hidden
            className={cn("size-12 max-sm:hidden", is_dragging ? "text-primary" : "text-muted-foreground")}
          />
        )}

        <span className={cn("grid max-w-full min-w-0 gap-1", !is_reading && "max-sm:contents")}>
          <span
            id={title_id}
            className={cn(
              "text-foreground",
              is_reading ? "text-base font-medium break-all" : "text-lg font-semibold text-balance max-sm:sr-only",
            )}
          >
            <bdi>{is_reading ? (file_name ?? t("page.upload_processing")) : t("page.upload_title")}</bdi>
          </span>
          <span
            id={hint_id}
            className="text-sm text-pretty text-muted-foreground max-sm:order-last"
          >
            {phase_text ? t(phase_text) : t("page.upload_hint", get_tiktok_names(t))}
          </span>
        </span>

        {!is_reading && (
          <span className="grid justify-items-center gap-2 max-sm:w-full">
            <span
              id={choose_id}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "pointer-coarse:h-11",
                "max-sm:h-auto max-sm:min-h-12 max-sm:w-full max-sm:text-base max-sm:whitespace-normal",
              )}
            >
              {t("page.choose_file")}
            </span>
            <span className="text-sm text-muted-foreground pointer-coarse:hidden">{t("page.upload_drop")}</span>
            <span className="text-sm text-pretty text-muted-foreground">{t("page.upload_promise")}</span>
          </span>
        )}

        <input
          id={input_id}
          type="file"
          accept=".zip,.json,.txt"
          multiple
          onChange={handle_input_change}
          disabled={is_loading}
          aria-labelledby={`${title_id} ${choose_id}`}
          aria-describedby={hint_id}
          className="sr-only"
        />
      </label>

      <Get_File_Link />

      <p
        role="status"
        className="sr-only"
      >
        {is_loading ? t(phase_text ?? "page.upload_processing") : ""}
      </p>
    </div>
  );
}

/**
 * Most people who come here on a phone have no file yet, so the way to one is a button there, above the one to choose a file.
 * On computers and for somebody who has requested a file, it is a line of text below.
 */
function Get_File_Link({ is_button = false }: { is_button?: boolean }) {
  const { t_rich } = useTexts();
  const friend = useData_store((state) => state.friend);

  const handle_click = (event: MouseEvent) => {
    // The link would replace the friend's numbers in the address, and a reload would lose them.
    if (!friend) return;
    event.preventDefault();
    show_instructions();
  };

  return (
    <p
      className={cn(
        "text-center text-sm text-pretty text-muted-foreground",
        is_button
          ? "grid gap-2 group-has-data-requested/start:hidden sm:hidden"
          : "max-sm:group-not-has-data-requested/start:hidden",
      )}
    >
      {t_rich("page.upload_no_file", {
        link: (children) => (
          <a
            href={`#${INSTRUCTIONS_ID}`}
            onClick={handle_click}
            className={
              is_button
                ? cn(buttonVariants(), "h-auto min-h-12 text-base whitespace-normal")
                : "relative font-medium text-primary underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-3"
            }
          >
            {children}
          </a>
        ),
      })}
    </p>
  );
}

function get_phase_text(phase: Upload_Phase | null, file_name: string | null): Text_Key<"page"> | null {
  if (phase === "reading")
    return /\.zip$/i.test(file_name ?? "") ? "page.upload_reading_zip" : "page.upload_reading_file";
  if (phase === "parsing") return "page.upload_parsing";
  if (phase === "checking") return "page.upload_checking";
  return null;
}

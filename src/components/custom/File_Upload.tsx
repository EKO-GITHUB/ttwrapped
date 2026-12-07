"use client";

import { Loader2, Upload } from "lucide-react";
import React, { useId, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { list_dropped_files, list_input_files } from "@/lib/chosen_files";
import { format_count } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Chosen_File, Upload_Phase } from "@/stores/types";
import { useData_store } from "@/stores/useData_store";

export default function File_Upload() {
  const [is_dragging, set_is_dragging] = useState(false);
  const [file_name, set_file_name] = useState<string | null>(null);
  const input_id = useId();
  const title_id = useId();
  const choose_id = useId();
  const hint_id = useId();

  const is_loading = useData_store((state) => state.is_loading);
  const upload_phase = useData_store((state) => state.upload_phase);
  const handle_file_load = useData_store((state) => state.handle_file_load);

  const phase_label = describe_phase(upload_phase, file_name);

  const name_files = (files: Chosen_File[]) => {
    const [first] = files;
    set_file_name(files.length > 1 ? `${format_count(files.length)} files` : (first?.file.name ?? null));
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
    <div>
      <label
        htmlFor={input_id}
        data-dragging={is_dragging}
        aria-busy={is_loading}
        onDragOver={handle_drag_over}
        onDragLeave={handle_drag_leave}
        onDrop={handle_drop}
        className={cn(
          "relative flex flex-col items-center gap-4 rounded-xl border-2 border-dashed border-input p-6 text-center transition-colors duration-150 sm:p-8",
          "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-solid",
          is_loading
            ? "cursor-wait bg-muted"
            : "cursor-pointer bg-card hover:border-muted-foreground hover:bg-muted data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/5",
        )}
      >
        {is_loading ? (
          <Loader2
            aria-hidden
            className="size-12 animate-spin text-muted-foreground motion-reduce:animate-none"
          />
        ) : (
          <Upload
            aria-hidden
            className={cn("size-12", is_dragging ? "text-primary" : "text-muted-foreground")}
          />
        )}

        <span className="grid max-w-full min-w-0 gap-1">
          <span
            id={title_id}
            className={cn(
              "text-foreground",
              is_loading ? "text-base font-medium break-all" : "text-lg font-semibold text-balance",
            )}
          >
            {is_loading ? (file_name ?? "Processing your data") : "Upload your TikTok export"}
          </span>
          <span
            id={hint_id}
            className="text-sm text-muted-foreground"
          >
            {is_loading
              ? (phase_label ?? "This may take a moment")
              : "The ZIP from TikTok's “Download your data” page, or the JSON or TXT files from it"}
          </span>
        </span>

        {!is_loading && (
          <span className="grid justify-items-center gap-2">
            <span
              id={choose_id}
              className={cn(buttonVariants({ variant: "outline" }), "pointer-coarse:h-11")}
            >
              Choose a file
            </span>
            <span className="text-sm text-muted-foreground pointer-coarse:hidden">or drop files or a folder here</span>
            <span className="text-sm text-muted-foreground">Your file stays on this device. No ads, no account.</span>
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

      <p className="mt-3 text-center text-sm text-pretty text-muted-foreground">
        No file yet?{" "}
        <a
          href="#instructions"
          className="relative font-medium text-primary underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-3"
        >
          Get it from TikTok
        </a>
      </p>

      <p
        role="status"
        className="sr-only"
      >
        {is_loading ? (phase_label ?? "Processing your data…") : ""}
      </p>
    </div>
  );
}

function describe_phase(phase: Upload_Phase | null, file_name: string | null) {
  if (phase === "reading") {
    return file_name?.toLowerCase().endsWith(".zip")
      ? "Step 1 of 3: Reading your ZIP…"
      : "Step 1 of 3: Reading your file…";
  }
  if (phase === "parsing") return "Step 2 of 3: Parsing your data…";
  if (phase === "checking") return "Step 3 of 3: Checking each section of your export…";
  return null;
}

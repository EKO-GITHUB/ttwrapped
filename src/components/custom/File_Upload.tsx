"use client";

import { Loader2, Upload } from "lucide-react";
import React, { useId, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Upload_Phase } from "@/stores/types";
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

  const handle_file = (file: File) => {
    set_file_name(file.name);
    void handle_file_load(file);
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
    if (is_loading) return;

    const file = e.dataTransfer.files[0];
    if (file) {
      handle_file(file);
    }
  };

  const handle_input_change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handle_file(file);
    }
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
              : "The .json or .zip file from TikTok's “Download your data” page"}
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
            <span className="text-sm text-muted-foreground pointer-coarse:hidden">or drag and drop it here</span>
          </span>
        )}

        <input
          id={input_id}
          type="file"
          accept=".json,.zip"
          onChange={handle_input_change}
          disabled={is_loading}
          aria-labelledby={`${title_id} ${choose_id}`}
          aria-describedby={hint_id}
          className="sr-only"
        />
      </label>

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

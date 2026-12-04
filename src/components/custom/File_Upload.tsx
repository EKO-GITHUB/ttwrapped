"use client";

import { Loader2, Upload } from "lucide-react";
import React, { useRef, useState } from "react";
import { useData_store } from "@/stores/useData_store";

export default function File_Upload() {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const is_loading = useData_store((state) => state.is_loading);
  const handle_file_load = useData_store((state) => state.handle_file_load);

  const handleFile = async (file: File) => {
    setFileName(file.name);
    await handle_file_load(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-8 transition-colors duration-150 ${
        is_loading
          ? "cursor-wait border-slate-300 bg-muted"
          : isDragging
            ? "cursor-pointer border-primary bg-primary/5"
            : "cursor-pointer border-slate-300 bg-card hover:border-slate-400 hover:bg-muted"
      }`}
      onDragOver={is_loading ? undefined : handleDragOver}
      onDragLeave={is_loading ? undefined : handleDragLeave}
      onDrop={is_loading ? undefined : handleDrop}
      onClick={is_loading ? undefined : handleClick}
    >
      {is_loading ? (
        <Loader2
          className="animate-spin text-muted-foreground"
          size={48}
        />
      ) : (
        <Upload
          className={isDragging ? "text-primary" : "text-muted-foreground"}
          size={48}
        />
      )}

      <div className="text-center">
        <p className="text-lg font-semibold text-foreground">
          {is_loading ? "Processing your data..." : fileName ? fileName : "Upload TikTok Data"}
        </p>
        <p className="text-sm text-muted-foreground">
          {is_loading
            ? "This may take a moment"
            : fileName
              ? "Tap, click or drag to upload a different file"
              : "Tap, click or drag and drop your JSON or ZIP file here"}
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.zip"
        onChange={handleFileInput}
        className="hidden"
        disabled={is_loading}
      />
    </div>
  );
}

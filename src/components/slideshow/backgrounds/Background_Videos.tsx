"use client";

import React from "react";
import { Scrolling_Background_Snippets } from "@/components/slideshow/backgrounds/Scrolling_Background_Snippets";

export function Background_Videos() {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <Scrolling_Background_Snippets />
    </div>
  );
}

import { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Buttons on the story's coloured grounds: an ink pill, or a white one with an ink outline. */
export function Story_Button({
  variant = "paper",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: "ink" | "paper" }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full border-3 border-[#232158] px-5 py-2 text-center font-bold transition-colors outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#232158] focus-visible:outline-solid aria-disabled:cursor-wait [&_svg]:size-5 [&_svg]:shrink-0",
        variant === "ink" ? "bg-[#232158] text-white hover:bg-[#38357c]" : "bg-white text-[#232158] hover:bg-[#DDF7E6]",
        className,
      )}
      {...props}
    />
  );
}

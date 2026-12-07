import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * A button that reads like a link, for text in a table or tile that leads to another part of the dashboard. Its larger
 * touch area lies outside the layout, so the text stays in line with the cells beside it.
 */
export default function Text_Button({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "relative inline-block rounded-sm text-start text-sm font-medium text-primary before:absolute before:inset-x-0 before:-inset-y-0.5 hover:underline pointer-coarse:before:-inset-y-3",
        className,
      )}
      {...props}
    />
  );
}

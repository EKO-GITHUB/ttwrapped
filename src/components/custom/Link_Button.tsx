import { ExternalLink } from "lucide-react";
import React from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Link_Button({
  href,
  children,
  className = "",
  show_icon = true,
}: {
  href: string;
  children?: React.ReactNode;
  className?: string;
  show_icon?: boolean;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "min-h-11 sm:min-h-9", className)}
    >
      {children || "View on TikTok"}
      {show_icon && <ExternalLink className="size-3.5" />}
    </a>
  );
}

import { FileQuestion } from "lucide-react";
import React from "react";
import { cn } from "@/lib/utils";

export default function Empty_State({
  message = "No data available",
  description,
  icon,
  className = "",
  highlighted_section,
}: {
  message?: string;
  description?: string;
  icon?: React.ReactNode;
  className?: string;
  highlighted_section:
    | "Ads and data"
    | "App Settings"
    | "Comment"
    | "Direct Message"
    | "Income Plus Wallet Transactions"
    | "Location Review"
    | "Post"
    | "Profile"
    | "TikTok Shop"
    | "Tiktok Live"
    | "Your Activity";
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-muted/50 p-12 text-center ${className}`}
    >
      <div className="mb-4 text-muted-foreground">{icon || <FileQuestion className="h-12 w-12" />}</div>
      <h3 className="mb-2 text-lg font-semibold text-foreground/80">{message}</h3>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      <div className={"grid w-max max-w-full min-w-0 justify-start overflow-x-auto text-start text-xs"}>
        <p className="text-muted-foreground">{"{"}</p>
        <p>
          <span className={cn("ml-4", highlighted_section == "Ads and data" ? "text-destructive" : "text-foreground")}>
            {'    "Ads and data": {...}'}
          </span>
        </p>
        <p>
          <span className={cn("ml-4", highlighted_section == "App Settings" ? "text-destructive" : "text-foreground")}>
            {'    "App Settings": {...}'}
          </span>
        </p>
        <p>
          <span className={cn("ml-4", highlighted_section == "Comment" ? "text-destructive" : "text-foreground")}>
            {'    "Comment": {...}'}
          </span>
        </p>
        <p>
          <span
            className={cn("ml-4", highlighted_section == "Direct Message" ? "text-destructive" : "text-foreground")}
          >
            {'    "Direct Message": {...}'}
          </span>
        </p>
        <p>
          <span
            className={cn(
              "ml-4",
              highlighted_section == "Income Plus Wallet Transactions" ? "text-destructive" : "text-foreground",
            )}
          >
            {'    "Income Plus Wallet Transactions": {...}'}
          </span>
        </p>
        <p>
          <span
            className={cn("ml-4", highlighted_section == "Location Review" ? "text-destructive" : "text-foreground")}
          >
            {'    "Location Review": {...}'}
          </span>
        </p>
        <p>
          <span className={cn("ml-4", highlighted_section == "Post" ? "text-destructive" : "text-foreground")}>
            {'    "Post": {...}'}
          </span>
        </p>
        <p>
          <span className={cn("ml-4", highlighted_section == "Profile" ? "text-destructive" : "text-foreground")}>
            {'    "Profile": {...}'}
          </span>
        </p>
        <p>
          <span className={cn("ml-4", highlighted_section == "TikTok Shop" ? "text-destructive" : "text-foreground")}>
            {'    "TikTok Shop": {...}'}
          </span>
        </p>
        <p>
          <span className={cn("ml-4", highlighted_section == "Tiktok Live" ? "text-destructive" : "text-foreground")}>
            {'    "Tiktok Live": {...}'}
          </span>
        </p>
        <p>
          <span className={cn("ml-4", highlighted_section == "Your Activity" ? "text-destructive" : "text-foreground")}>
            {'    "Your Activity": {...}'}
          </span>
        </p>
        <p className="text-muted-foreground">{"}"}</p>
      </div>
    </div>
  );
}

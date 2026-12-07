import { AlertCircle, FileWarning, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { localize_path } from "@/i18n/languages";
import { get_language, t } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { type TikTok_Data, TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";

type Export_Section = keyof TikTok_Data;

const EXPORT_SECTIONS = Object.keys(TikTok_Data_Schema.shape) as Export_Section[];

type Empty_State_Props = { action?: ReactNode; className?: string } & (
  | { variant: "no_items"; icon: LucideIcon; title: string; description: string }
  | { variant: "parse_error"; section: Export_Section }
);

/**
 * One empty or error state for every data region. `no_items` says why a section has nothing to show; `parse_error`
 * names the part of the export that couldn't be read, marks it in the list of the export's top-level keys and links
 * to the troubleshooting tips.
 */
export default function Empty_State(props: Empty_State_Props) {
  if (props.variant === "parse_error") {
    return (
      <Empty_State_Frame
        icon={FileWarning}
        title={t("shared.unreadable_title")}
        description={t("shared.unreadable_description", { section: props.section })}
        action={props.action ?? <Troubleshooting_Link />}
        className={props.className}
      >
        <Export_Section_List failing_section={props.section} />
      </Empty_State_Frame>
    );
  }

  return (
    <Empty_State_Frame
      icon={props.icon}
      title={props.title}
      description={props.description}
      action={props.action}
      className={props.className}
    />
  );
}

function Empty_State_Frame({
  icon: Icon,
  title,
  description,
  action,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-lg bg-muted/40 px-4 py-8 text-center sm:px-8", className)}>
      <Icon
        aria-hidden
        className="size-10 text-muted-foreground"
      />
      <h3 className="mt-3 text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-prose text-sm text-pretty text-muted-foreground">{description}</p>
      {children}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function Export_Section_List({ failing_section }: { failing_section: Export_Section }) {
  return (
    <div
      dir="ltr"
      className="mt-4 w-fit max-w-full text-start font-mono text-xs"
    >
      <p
        aria-hidden
        className="text-muted-foreground"
      >
        {"{"}
      </p>
      <ul aria-label={t("shared.unreadable_parts_label")}>
        {EXPORT_SECTIONS.map((section) => {
          const is_failing = section === failing_section;
          return (
            <li
              key={section}
              className={cn(
                "flex flex-wrap items-center gap-x-2 ps-4",
                is_failing ? "font-semibold text-destructive" : "text-muted-foreground",
              )}
            >
              <span className="min-w-0 break-words">{`"${section}": {...}`}</span>
              {is_failing && (
                <span className="inline-flex items-center gap-1 font-sans">
                  <AlertCircle
                    aria-hidden
                    className="size-3.5 shrink-0"
                  />
                  {t("shared.unreadable_part_mark")}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <p
        aria-hidden
        className="text-muted-foreground"
      >
        {"}"}
      </p>
    </div>
  );
}

function Troubleshooting_Link() {
  return (
    <Button
      asChild
      variant="outline"
      size="sm"
    >
      <Link href={localize_path(get_language(), "/usage#troubleshooting")}>{t("shared.unreadable_tips_link")}</Link>
    </Button>
  );
}

"use client";

import { useTexts } from "@/i18n/Texts_Provider";
import { cn } from "@/lib/utils";

type Header_Props =
  | { variant: "hero"; className?: string }
  | { variant: "compact"; title: string; description?: string; className?: string };

export default function Header(props: Header_Props) {
  const { t } = useTexts();
  if (props.variant === "compact") {
    return (
      <div className={cn("grid gap-1", props.className)}>
        <h1 className="text-2xl font-semibold text-balance text-foreground">{props.title}</h1>
        {props.description && <p className="text-sm text-muted-foreground">{props.description}</p>}
      </div>
    );
  }

  return (
    <div className={cn("grid gap-2 text-center", props.className)}>
      <h1 className="text-4xl font-bold tracking-tight text-balance text-foreground sm:text-5xl">
        {t("page.hero_title")}
      </h1>
      <p className="text-lg text-muted-foreground">{t("page.hero_text")}</p>
    </div>
  );
}

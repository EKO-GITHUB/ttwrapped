"use client";

import { ChevronDown, Globe } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { useTexts } from "@/i18n/Texts_Provider";
import { LANGUAGES, localize_path } from "@/i18n/languages";
import { cn, page_container } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";
import { useLanguage_Link } from "./useLanguage_Link";

export default function Site_Nav() {
  const { language, t } = useTexts();
  const has_language_links = useLanguage_Link() !== null;
  const go_home = useData_store((state) => state.go_home);
  const is_demo_mode = useData_store((state) => state.is_demo_mode && state.view_state !== "upload");

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <div className={cn(page_container, "flex min-h-14 flex-wrap items-center gap-x-3")}>
        <Link
          href={localize_path(language, "/")}
          className="flex items-center gap-2"
          onClick={go_home}
        >
          <Image
            src="/logo.svg"
            width={28}
            height={28}
            alt={t("page.nav_logo")}
          />
          <span className="text-lg font-semibold text-foreground/80">TTWrapped</span>
        </Link>
        {is_demo_mode && <Badge variant="outline">{t("page.nav_demo")}</Badge>}
        {has_language_links && (
          <button
            type="button"
            popoverTarget="languages"
            aria-describedby="languages-heading"
            className="ms-auto inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-foreground/80 hover:text-foreground"
          >
            <Globe
              aria-hidden
              className="size-4"
            />
            {LANGUAGES[language].name}
            <ChevronDown
              aria-hidden
              className="size-4"
            />
          </button>
        )}
      </div>
    </nav>
  );
}

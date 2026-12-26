"use client";

import { ChevronDown, Globe } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MouseEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { useTexts } from "@/i18n/Texts_Provider";
import { LANGUAGES, localize_path } from "@/i18n/languages";
import { cn, page_container } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";
import { useLanguage_Link } from "./useLanguage_Link";

export default function Site_Nav() {
  const { language, t } = useTexts();
  const home = localize_path(language, "/");
  const is_at_home = usePathname() === home;
  const has_language_links = useLanguage_Link() !== null;
  const go_home = useData_store((state) => state.go_home);
  const is_demo_mode = useData_store((state) => state.is_demo_mode && state.view_state !== "upload");

  const handle_home = (event: MouseEvent) => {
    go_home();
    if (!is_at_home || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Next would ask the server for the page and, without a connection, reload it: the open file would be gone.
    event.preventDefault();
    window.scrollTo(0, 0);
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <div className={cn(page_container, "flex min-h-14 flex-wrap items-center gap-x-3")}>
        <Link
          href={home}
          // The home page would fetch itself again.
          prefetch={is_at_home ? false : "auto"}
          className="flex items-center gap-2"
          onClick={handle_home}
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

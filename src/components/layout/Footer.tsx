import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { GitHub_Icon } from "@/components/custom/Brand_Icons";
import { Feedback } from "@/components/custom/Feedback";
import { Ad_Choices, Footer_Link } from "@/components/layout/Landing_Page";
import Language_Links from "@/components/layout/Language_Links";
import { get_texts } from "@/i18n/get_texts";
import { Language, localize_path } from "@/i18n/languages";
import { cn, page_container } from "@/lib/utils";

const FEATURES = ["page.footer_open_source", "page.footer_privacy", "page.footer_client_side"] as const;

const legal_link_class = "inline-flex min-h-11 items-center underline transition-colors hover:text-foreground/80";

export default async function Footer({ language }: { language: Language }) {
  const { t } = await get_texts(language);

  return (
    <footer className="mt-16 border-t border-border">
      <div className={cn(page_container, "flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between")}>
        <div className="flex flex-col gap-3">
          <Logo />
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {FEATURES.map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-1.5"
              >
                <Check
                  aria-hidden
                  className="size-4 shrink-0"
                />
                {t(feature)}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col items-start gap-3 md:items-end lg:shrink-0">
          <Author_Link photo_text={t("page.footer_author")} />
          <div className="flex flex-wrap items-center gap-x-4 text-sm text-foreground md:justify-end">
            <Feedback />
            <Ad_Choices className={legal_link_class} />
            <Footer_Link
              href={localize_path(language, "/terms")}
              className={legal_link_class}
            >
              {t("page.footer_terms")}
            </Footer_Link>
            <Footer_Link
              href={localize_path(language, "/usage")}
              className={legal_link_class}
            >
              {t("page.footer_usage")}
            </Footer_Link>
            <Footer_Link
              href={localize_path(language, "/impressum")}
              className={legal_link_class}
            >
              {t("page.footer_impressum")}
            </Footer_Link>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("page.footer_rights", { year: String(new Date().getFullYear()) })}
          </p>
        </div>
      </div>
      <Language_Links />
    </footer>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <Image
        src="/logo.svg"
        width={28}
        height={28}
        alt=""
      />
      <span className="text-lg font-semibold text-foreground/80">TTWrapped</span>
    </div>
  );
}

function Author_Link({ photo_text }: { photo_text: string }) {
  return (
    <Link
      className="flex items-center gap-3 rounded-xl bg-muted/50 p-2.5 transition-colors duration-150 hover:bg-muted"
      href="https://github.com/EKO-GITHUB"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Image
        className="rounded-full border-2 border-background"
        width={28}
        height={28}
        src="https://avatars.githubusercontent.com/u/25434461?v=4"
        alt={photo_text}
      />
      <div className="hidden text-start md:block">
        <div className="text-sm font-semibold">Murad Tochiev</div>
        <div className="text-xs text-muted-foreground">
          <span dir="ltr">@EKO-GITHUB</span>
        </div>
      </div>
      <GitHub_Icon className="size-4.5 text-foreground/80" />
    </Link>
  );
}

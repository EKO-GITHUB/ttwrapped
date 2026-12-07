import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";
import { get_texts } from "@/i18n/get_texts";
import { Language, localize_path } from "@/i18n/languages";
import { EMAIL } from "@/lib/operator";
import { cn, page_container } from "@/lib/utils";

export type Prose_Section = {
  id: string;
  title: string;
  content: React.ReactNode;
};

const prose_link = "underline underline-offset-4 hover:text-foreground";

/**
 * The layout of the long text pages (Terms, Usage): a `Text_Page` with an "On this page" list and one linkable section per
 * entry. Each section's id sits on its h2, so `/page#id` lands on the heading below the sticky nav. `path` is the English
 * address.
 */
export default async function Prose_Page({
  language,
  path,
  title,
  lead,
  sections,
}: {
  language: Language;
  path: string;
  title: string;
  lead: React.ReactNode;
  sections: Prose_Section[];
}) {
  const { t } = await get_texts(language);

  return (
    <Text_Page
      language={language}
      title={title}
      lead={
        <>
          {lead}
          <Translation_Note
            language={language}
            english_path={path}
          />
        </>
      }
    >
      <Contents
        title={t("long.on_this_page")}
        sections={sections}
      />

      <div className="space-y-10">
        {sections.map((section) => (
          <section
            key={section.id}
            className="space-y-3"
          >
            <h2
              id={section.id}
              className="scroll-mt-4 text-2xl font-semibold text-balance"
            >
              {section.title}
            </h2>
            {section.content}
          </section>
        ))}
      </div>
    </Text_Page>
  );
}

/** The shared page edge, the way back and a 65ch column of 16px text, with the title and `lead` (a line or two) at its top. */
export async function Text_Page({
  language,
  title,
  lead,
  children,
}: {
  language: Language;
  title: string;
  lead: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = await get_texts(language);

  return (
    <main className="flex grow flex-col">
      <div className={cn(page_container, "grow py-8")}>
        <Link
          href={localize_path(language, "/")}
          className="-ms-1 mb-4 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft
            aria-hidden
            className="size-4 rtl:-scale-x-100"
          />
          {t("long.back_home")}
        </Link>

        <article className="max-w-prose text-base/7 text-pretty text-foreground/80">
          <header className="mb-10 space-y-2">
            <h1 className="text-4xl font-bold text-balance text-foreground">{title}</h1>
            {lead}
          </header>

          {children}
        </article>
      </div>
    </main>
  );
}

function Contents({ title, sections }: { title: string; sections: Prose_Section[] }) {
  return (
    <nav
      aria-labelledby="on-this-page"
      className="mb-10 border-s-2 border-border ps-4"
    >
      <h2
        id="on-this-page"
        className="text-sm font-semibold text-foreground"
      >
        {title}
      </h2>
      <ol className="mt-2 grid gap-1 text-sm">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className={cn(prose_link, "inline-flex min-h-6 items-center pointer-coarse:min-h-11")}
            >
              {section.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * At the top of a text with legal weight. `english_path` is where the English one is, in a new tab because an open file
 * would be gone.
 */
export async function Translation_Note({ language, english_path }: { language: Language; english_path: string }) {
  if (language === "en") return null;
  const { t, t_rich } = await get_texts(language);

  return (
    <p>
      {t_rich("long.translation_note", {
        english_link: (children) => (
          <a
            href={english_path}
            hrefLang="en"
            target="_blank"
            className={prose_link}
          >
            {children}
            <span className="sr-only"> {t("page.opens_in_new_tab")}</span>
          </a>
        ),
      })}
    </p>
  );
}

/** For the tags of `t_rich`, like `strong`. */
export function link_to(href: string) {
  const Element = href.startsWith("/") ? Link : "a";
  return function render_link(children: React.ReactNode) {
    return (
      <Element
        href={href}
        className={prose_link}
      >
        {children}
      </Element>
    );
  };
}

/** Not what is in the tag: in right-to-left languages `{email}` has invisible marks, which would be copied with it. */
export function email_link() {
  return link_to(`mailto:${EMAIL}`)(EMAIL);
}

export function strong(children: React.ReactNode) {
  return <strong>{children}</strong>;
}

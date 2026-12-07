import { Trash2 } from "lucide-react";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { t } from "@/i18n/texts";
import { format_count, format_date } from "@/lib/format";

export default function Deleted_Posts_Section({ deleted_posts }: { deleted_posts: unknown[] }) {
  if (!deleted_posts || deleted_posts.length === 0) {
    return null;
  }

  return (
    <Accordion
      type="single"
      collapsible
    >
      <AccordionItem
        value="deleted-posts"
        className="border-b-0"
      >
        <AccordionTrigger className="py-2 hover:no-underline">
          <span className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Trash2
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
            {t("activity.deleted_posts_title")}
            <span className="text-sm font-normal text-muted-foreground tabular-nums">
              ({format_count(deleted_posts.length)})
            </span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="pb-0">
          <p className="text-sm text-muted-foreground">{t("activity.deleted_posts_text")}</p>

          <ul className="mt-2 divide-y divide-border">
            {deleted_posts.map((post, index) => {
              const post_obj = post as Record<string, unknown>;
              const has_date = post_obj && typeof post_obj === "object" && "Date" in post_obj;
              const has_title = post_obj && typeof post_obj === "object" && "Title" in post_obj;

              return (
                <li
                  key={index}
                  className="grid gap-1 py-3"
                >
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium">{t("activity.deleted_posts_number", { number: index + 1 })}</span>
                    {has_date && <span>{format_date(String(post_obj.Date))}</span>}
                  </div>
                  {has_title && String(post_obj.Title).trim() !== "" && (
                    <p className="text-sm break-words text-foreground">
                      <bdi>{String(post_obj.Title)}</bdi>
                    </p>
                  )}
                  {!has_title && (
                    <p className="text-sm">
                      <Empty_Value label={t("activity.deleted_posts_no_title")} />
                    </p>
                  )}

                  <details>
                    <summary className="w-fit cursor-pointer rounded-sm text-xs text-muted-foreground hover:text-foreground">
                      {t("activity.deleted_posts_raw_data")}
                    </summary>
                    <pre
                      dir="ltr"
                      className="mt-2 overflow-auto rounded-md bg-muted p-2 text-xs"
                    >
                      {JSON.stringify(post, null, 2)}
                    </pre>
                  </details>
                </li>
              );
            })}
          </ul>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

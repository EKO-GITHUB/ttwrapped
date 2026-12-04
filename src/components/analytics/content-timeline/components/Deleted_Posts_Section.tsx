import { Trash2 } from "lucide-react";
import Empty_Value from "@/components/analytics/shared/Empty_Value";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

export default function Deleted_Posts_Section({ deleted_posts }: { deleted_posts: unknown[] }) {
  if (!deleted_posts || deleted_posts.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-border bg-muted/50 p-4">
      <Accordion
        type="single"
        collapsible
      >
        <AccordionItem
          value="deleted-posts"
          className="border-none"
        >
          <AccordionTrigger className="py-2 hover:no-underline">
            <span className="flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold text-foreground">Recently Deleted Posts</span>
              <Badge
                variant="secondary"
                shape="count"
              >
                {deleted_posts.length}
              </Badge>
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-3 pt-2">
              <p className="text-sm text-muted-foreground">
                These posts were recently deleted from your TikTok account. The data structure may vary.
              </p>

              <div className="space-y-2">
                {deleted_posts.map((post, index) => {
                  const post_obj = post as Record<string, unknown>;
                  const has_date = post_obj && typeof post_obj === "object" && "Date" in post_obj;
                  const has_title = post_obj && typeof post_obj === "object" && "Title" in post_obj;

                  return (
                    <div
                      key={index}
                      className="rounded border border-border bg-card p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-muted-foreground">Post #{index + 1}</span>
                            {has_date && (
                              <span className="text-xs text-muted-foreground">
                                {new Date(String(post_obj.Date)).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </span>
                            )}
                          </div>
                          {has_title && String(post_obj.Title).trim() !== "" && (
                            <p className="text-sm text-foreground/80">{String(post_obj.Title)}</p>
                          )}
                          {!has_title && (
                            <p className="text-sm">
                              <Empty_Value label="No title available" />
                            </p>
                          )}
                        </div>
                      </div>

                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground/80">
                          View raw data
                        </summary>
                        <pre className="mt-2 overflow-auto rounded bg-muted p-2 text-xs">
                          {JSON.stringify(post, null, 2)}
                        </pre>
                      </details>
                    </div>
                  );
                })}
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

"use client";

import { MessageCircle } from "lucide-react";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import List_Footer from "@/components/analytics/shared/List_Footer";
import Marked_Text from "@/components/analytics/shared/Marked_Text";
import Save_Csv_Button from "@/components/analytics/shared/Save_Csv_Button";
import Text_Button from "@/components/analytics/shared/Text_Button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Text_Key } from "@/i18n/messages";
import { t, t_rich } from "@/i18n/texts";
import { get_conversations } from "@/lib/dashboard/conversations";
import type { Csv_Column } from "@/lib/dashboard/csv";
import {
  type Findable_Text,
  type Found_Kind,
  type Found_Texts,
  find_texts,
  list_findable_texts,
} from "@/lib/dashboard/find_text";
import { format_count, format_date_time } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

const PAGE_SIZE = 6;
const MOST_CHATS = 4;

const KINDS: { kind: Found_Kind; label: Text_Key }[] = [
  { kind: "search", label: "watching.find_searches" },
  { kind: "comment", label: "watching.find_comments" },
  { kind: "message", label: "watching.find_messages" },
];

/** One search box over everything that can be found by its words: searches, comments, messages and chat partners. */
export default function Find_Box() {
  const id = useId();
  const [query, set_query] = useState("");
  const shown_query = useDeferredValue(query.trim());

  return (
    <section
      aria-labelledby={`${id}-label`}
      className="grid gap-2"
    >
      <label
        id={`${id}-label`}
        htmlFor={id}
        className="text-sm font-medium text-foreground"
      >
        {t("watching.find_label")}
      </label>
      <Input
        id={id}
        type="search"
        value={query}
        onChange={(event) => set_query(event.target.value)}
        placeholder={t("watching.find_placeholder")}
        autoComplete="off"
        className="h-11 md:h-11 md:text-base"
      />
      {shown_query && <Find_Results query={shown_query} />}
    </section>
  );
}

function Find_Results({ query }: { query: string }) {
  const [chosen_kind, set_chosen_kind] = useState<Found_Kind | null>(null);
  const { show_chat } = useDashboard_View();
  const found = useFound_Texts(query);

  const kinds_found = KINDS.filter((option) => found.counts[option.kind] > 0);
  const kind = chosen_kind && found.counts[chosen_kind] > 0 ? chosen_kind : null;
  const texts = kind ? found.texts.filter((item) => item.kind === kind) : found.texts;

  if (found.texts.length === 0 && found.conversations.length === 0) {
    return (
      <p
        role="status"
        className="rounded-lg border border-border px-4 py-6 text-center text-sm wrap-anywhere text-muted-foreground"
      >
        {t("watching.find_nothing", { query })}
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      {found.conversations.length > 0 && (
        <ul
          aria-label={t("watching.find_people_label")}
          className="flex flex-wrap gap-2 border-b border-border p-3 last:border-b-0 sm:px-4"
        >
          {found.conversations.slice(0, MOST_CHATS).map((conversation) => (
            <li
              key={conversation.name}
              className="min-w-0"
            >
              <Button
                type="button"
                variant="outline"
                onClick={() => show_chat(conversation.name)}
                className="h-auto min-h-9 max-w-full whitespace-normal pointer-coarse:min-h-11"
              >
                <MessageCircle aria-hidden />
                <span className="min-w-0 text-start wrap-anywhere">
                  {t_rich("watching.find_open_chat_with", {
                    name: conversation.name,
                    messages: conversation.messages.length,
                    count: (children) => <span className="font-normal text-muted-foreground">{children}</span>,
                  })}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}

      {found.texts.length > 0 && (
        <>
          {kinds_found.length > 1 && (
            <div
              role="group"
              aria-label={t("watching.find_kinds_label")}
              className="flex flex-wrap gap-1 border-b border-border px-2 py-2 sm:px-3"
            >
              <Kind_Button
                label={t("watching.find_all")}
                count={found.texts.length}
                is_chosen={kind === null}
                on_click={() => set_chosen_kind(null)}
              />
              {kinds_found.map((option) => (
                <Kind_Button
                  key={option.kind}
                  label={t(option.label)}
                  count={found.counts[option.kind]}
                  is_chosen={kind === option.kind}
                  on_click={() => set_chosen_kind(option.kind)}
                />
              ))}
            </div>
          )}
          <Result_Pages
            key={`${kind} ${query}`}
            texts={texts}
            query={query}
          />
        </>
      )}
    </div>
  );
}

function Result_Pages({ texts, query }: { texts: Findable_Text[]; query: string }) {
  const [page, set_page] = useState(0);

  return (
    <>
      <ol
        aria-label={t("watching.find_results_label")}
        className="divide-y divide-border"
      >
        {texts.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((item, index) => (
          <Result_Item
            key={index}
            item={item}
            query={query}
          />
        ))}
      </ol>
      <List_Footer
        total={texts.length}
        page={page}
        page_size={PAGE_SIZE}
        on_page_change={set_page}
        action={
          <Save_Csv_Button
            file={{ file_name: `tiktok_found_${query}`, columns: FOUND_CSV_COLUMNS }}
            list_name={t("watching.find_results_label")}
            get_rows={() => texts}
          />
        }
        className="border-t border-border bg-muted/50 px-4 py-2"
      />
    </>
  );
}

function Result_Item({ item, query }: { item: Findable_Text; query: string }) {
  const { show_chat } = useDashboard_View();
  const { message } = item;

  return (
    <li className="flex items-start justify-between gap-4 px-4 py-2.5">
      <div className="min-w-0">
        <p
          dir="auto"
          className="line-clamp-3 w-fit max-w-full text-start text-sm wrap-anywhere text-foreground"
        >
          <Marked_Text
            text={item.text}
            query={query}
          />
        </p>
        <p className="text-xs wrap-anywhere text-muted-foreground tabular-nums">
          <bdi>{describe_source(item)}</bdi>
          {item.time !== null && (
            <>
              {" · "}
              <bdi>{format_date_time(item.time)}</bdi>
            </>
          )}
        </p>
      </div>
      {message && (
        <Text_Button
          onClick={() => show_chat(message.conversation.name, message.index)}
          className="shrink-0"
        >
          {t("watching.find_open_chat")}
        </Text_Button>
      )}
    </li>
  );
}

function Kind_Button({
  label,
  count,
  is_chosen,
  on_click,
}: {
  label: string;
  count: number;
  is_chosen: boolean;
  on_click: () => void;
}) {
  return (
    <Button
      type="button"
      variant={is_chosen ? "secondary" : "ghost"}
      size="sm"
      aria-pressed={is_chosen}
      onClick={on_click}
      className="pointer-coarse:h-11"
    >
      {label}
      <span className="font-normal text-muted-foreground tabular-nums">{format_count(count)}</span>
    </Button>
  );
}

const FOUND_CSV_COLUMNS: Csv_Column<Findable_Text>[] = [
  { header: t("watching.find_csv_date"), date: (row) => row.time },
  { header: t("watching.find_csv_source"), value: (row) => describe_source(row) },
  { header: t("watching.find_csv_text"), value: (row) => row.text },
];

/** The React Compiler would make the list of texts again for every query, which takes longer than the search. */
function useFound_Texts(query: string): Found_Texts {
  const searches = useData_store((state) =>
    state.your_activity_is_valid ? state.your_activity?.Searches.SearchList : undefined,
  );
  const comments = useData_store((state) =>
    state.comment_is_valid ? state.comment?.Comments.CommentsList : undefined,
  );
  const direct_message = useData_store((state) => (state.direct_message_is_valid ? state.direct_message : null));
  const profile = useData_store((state) => (state.profile_is_valid ? state.profile : null));

  const index = useMemo(() => {
    const conversations = direct_message ? get_conversations(direct_message, profile) : [];
    const texts = list_findable_texts({ searches: searches ?? [], comments: comments ?? [], conversations });
    return { conversations, texts };
  }, [searches, comments, direct_message, profile]);
  return find_texts(index.texts, index.conversations, query);
}

function describe_source({ kind, message }: Findable_Text) {
  if (!message) return t(kind === "search" ? "watching.find_source_search" : "watching.find_source_comment");
  const { name, messages } = message.conversation;
  const is_sent = messages[message.index]?.is_sent;
  return t(is_sent ? "watching.find_source_message_to" : "watching.find_source_message_from", { name });
}

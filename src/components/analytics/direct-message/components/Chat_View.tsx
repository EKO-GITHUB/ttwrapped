"use client";

import { ArrowLeft } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { useDashboard_View, useJump_Target } from "@/components/analytics/shared/Dashboard_View";
import List_Footer, { get_page_count } from "@/components/analytics/shared/List_Footer";
import Marked_Text from "@/components/analytics/shared/Marked_Text";
import Save_Csv_Button from "@/components/analytics/shared/Save_Csv_Button";
import Search_Input from "@/components/analytics/shared/Search_Input";
import Text_Button from "@/components/analytics/shared/Text_Button";
import { External_Link } from "@/components/analytics/shared/video_columns";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n/texts";
import type { Chat_Message, Conversation } from "@/lib/dashboard/conversations";
import type { Csv_Column } from "@/lib/dashboard/csv";
import { to_search_text } from "@/lib/dashboard/find_text";
import { get_video_id } from "@/lib/dashboard/video_age";
import { format_date_time, format_day_range, format_time, format_weekday_date } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 30;

type Indexed_Message = { message: Chat_Message; index: number };

/**
 * All messages with one person, oldest at the top of a page as in a chat. It opens on the latest page, or on the page
 * with the message somebody came for.
 */
export default function Chat_View({
  conversation,
  target_index,
}: {
  conversation: Conversation;
  target_index: number | null;
}) {
  const { close_chat, show_chat } = useDashboard_View();
  const { name, messages, sent } = conversation;
  const last_page = get_page_count(messages.length, PAGE_SIZE) - 1;
  const start_page = target_index === null ? last_page : Math.floor(target_index / PAGE_SIZE);

  const [query, set_query] = useState("");
  const [chosen_page, set_chosen_page] = useState(start_page);
  const found = find_messages(messages, useDeferredValue(query));
  const is_search = found.length !== messages.length;
  const page = Math.min(chosen_page, get_page_count(found.length, PAGE_SIZE) - 1);
  const page_messages = found.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const heading_ref = useJump_Target<HTMLHeadingElement>("chat", target_index === null);

  const handle_query_change = (next_query: string) => {
    set_query(next_query);
    set_chosen_page(next_query.trim() ? 0 : start_page);
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={close_chat}
          className="-ms-2 justify-self-start text-muted-foreground pointer-coarse:h-11"
        >
          <ArrowLeft
            aria-hidden
            className="rtl:-scale-x-100"
          />
          {t("activity.chat_back")}
        </Button>
        <h3
          ref={heading_ref}
          tabIndex={-1}
          className="scroll-mt-12 rounded-sm text-lg font-semibold wrap-anywhere text-foreground pointer-coarse:scroll-mt-16"
        >
          <bdi>{name}</bdi>
        </h3>
        <p className="text-sm text-muted-foreground tabular-nums">
          <bdi>{t("activity.chat_summary", { count: messages.length, sent })}</bdi> ·{" "}
          <bdi>{format_day_range(conversation.first_time, conversation.last_time)}</bdi>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Search_Input
          query={query}
          on_query_change={handle_query_change}
          label={t("activity.chat_search_label", { name })}
          placeholder={t("activity.chat_search_hint")}
          className="w-full sm:w-64"
        />
        {!is_search && last_page > 0 && (
          <>
            <Page_Link
              is_current={page === 0}
              on_click={() => set_chosen_page(0)}
            >
              {t("activity.chat_first_messages")}
            </Page_Link>
            <Page_Link
              is_current={page === last_page}
              on_click={() => set_chosen_page(last_page)}
            >
              {t("activity.chat_latest_messages")}
            </Page_Link>
          </>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <ol
          aria-label={t("activity.chat_messages_with", { name })}
          className="grid grid-cols-1 gap-1.5 p-3 sm:p-4"
        >
          {page_messages.map(({ message, index }, position) => (
            <Message_Item
              key={index}
              message={message}
              partner={name}
              query={query}
              is_target={index === target_index}
              starts_day={!is_same_day(message, page_messages[position - 1]?.message)}
              on_show_in_chat={is_search ? () => show_chat(name, index) : undefined}
            />
          ))}
          {page_messages.length === 0 && (
            <li className="py-6 text-center text-sm text-muted-foreground">{t("activity.chat_nothing_found")}</li>
          )}
        </ol>
        <List_Footer
          total={found.length}
          page={page}
          page_size={PAGE_SIZE}
          on_page_change={set_chosen_page}
          summary={is_search ? t("shared.table_filtered_from", { total: messages.length }) : undefined}
          action={
            <Save_Csv_Button
              file={{ file_name: `tiktok_messages_${name}`, columns: MESSAGE_CSV_COLUMNS }}
              list_name={t("activity.chat_messages_with", { name })}
              get_rows={() => found.map(({ message }) => message)}
            />
          }
          className="border-t border-border bg-muted/50 px-4 py-2"
        />
      </div>
    </div>
  );
}

function Message_Item({
  message,
  partner,
  query,
  is_target,
  starts_day,
  on_show_in_chat,
}: {
  message: Chat_Message;
  partner: string;
  query: string;
  is_target: boolean;
  starts_day: boolean;
  on_show_in_chat?: () => void;
}) {
  const target_ref = useJump_Target<HTMLDivElement>("chat", is_target);

  return (
    <li className="grid grid-cols-1">
      {starts_day && (
        <p className="pt-3 pb-1.5 text-center text-xs font-medium text-muted-foreground">
          {format_weekday_date(message.time)}
        </p>
      )}
      <div
        ref={target_ref}
        tabIndex={is_target ? -1 : undefined}
        className={cn(
          "grid max-w-[85%] scroll-mt-24 rounded-lg px-3 py-1.5 sm:max-w-prose",
          message.is_sent ? "justify-self-end bg-info-subtle" : "justify-self-start bg-muted",
          is_target && "ring-2 ring-ring",
        )}
      >
        <span className="sr-only">
          {message.is_sent ? t("activity.chat_you_wrote") : t("activity.chat_partner_wrote", { name: partner })}{" "}
        </span>
        <Message_Text
          content={message.content}
          query={query}
        />
        <time
          dateTime={new Date(message.time).toISOString()}
          title={format_date_time(message.time)}
          className="text-xs text-muted-foreground tabular-nums"
        >
          {format_time(message.time)}
        </time>
        {on_show_in_chat && (
          <Text_Button
            onClick={on_show_in_chat}
            className="justify-self-start text-xs"
          >
            {t("activity.chat_show_in_chat")}
          </Text_Button>
        )}
      </div>
    </li>
  );
}

function Message_Text({ content, query }: { content: string; query: string }) {
  const text = content.trim();
  if (!text) return <span className="text-sm text-muted-foreground italic">{t("activity.no_text")}</span>;
  if (get_video_id(text) && !/\s/.test(text))
    return <External_Link href={text}>{t("activity.chat_shared_video")}</External_Link>;

  return (
    <span
      dir="auto"
      className="text-sm wrap-anywhere whitespace-pre-line text-foreground"
    >
      <Marked_Text
        text={text}
        query={query}
      />
    </span>
  );
}

function Page_Link({
  is_current,
  on_click,
  children,
}: {
  is_current: boolean;
  on_click: () => void;
  children: string;
}) {
  return (
    <Button
      type="button"
      variant={is_current ? "secondary" : "ghost"}
      size="sm"
      onClick={on_click}
      aria-pressed={is_current}
      className="pointer-coarse:h-11"
    >
      {children}
    </Button>
  );
}

const MESSAGE_CSV_COLUMNS: Csv_Column<Chat_Message>[] = [
  { header: t("activity.chat_csv_date"), date: (row) => row.time },
  { header: t("activity.chat_csv_from"), value: (row) => row.from },
  { header: t("activity.chat_csv_message"), value: (row) => row.content },
];

function find_messages(messages: Chat_Message[], query: string): Indexed_Message[] {
  const needle = to_search_text(query);
  const indexed = messages.map((message, index) => ({ message, index }));
  return needle ? indexed.filter(({ message }) => to_search_text(message.content).includes(needle)) : indexed;
}

function is_same_day(message: Chat_Message, previous: Chat_Message | undefined) {
  return previous !== undefined && new Date(message.time).toDateString() === new Date(previous.time).toDateString();
}

"use client";

import { Check, Copy, Share } from "lucide-react";
import { useId, useState } from "react";
import { Story_Button } from "@/components/slideshow/Story_Button";
import { copy_text } from "@/components/slideshow/share_image";
import { Image_Context } from "@/components/slideshow/story_images";
import { localize_path } from "@/i18n/languages";
import { get_language, t } from "@/i18n/texts";
import { SITE_URL } from "@/lib/site_url";
import { get_character_name } from "@/stores/story/characters";
import { Friend_Numbers, create_friend_hash, get_friend_numbers, list_numbers } from "@/stores/story/friend_numbers";
import { get_title_text } from "@/stores/story/scroll_title";
import { useData_store } from "@/stores/useData_store";

/** The numbers of a friend who sent a link, beside the person's own, and a link to send back. */
export function Friend_Section({ context }: { context: Image_Context }) {
  const friend = useData_store((state) => state.friend);
  // The demo's person isn't "you", and nobody has a friend to compare them with.
  if (context.is_demo_mode) return null;

  return (
    <section
      aria-labelledby="friend-heading"
      className="grid gap-4 rounded-2xl border-3 border-black bg-white p-5"
    >
      <h2
        id="friend-heading"
        className="text-xl font-extrabold"
      >
        {friend ? t("cards.friend_heading_both") : t("cards.friend_heading")}
      </h2>
      {friend && (
        <Comparison
          own={get_friend_numbers(context, true)}
          friend={friend}
        />
      )}
      <Send_Link
        context={context}
        is_answer={friend !== null}
      />
    </section>
  );
}

function Comparison({ own, friend }: { own: Friend_Numbers; friend: Friend_Numbers }) {
  const rows = [
    ...(own.title && friend.title
      ? [
          {
            id: "title",
            label: t("cards.friend_scroll_title"),
            mine: get_title_text(own.title),
            theirs: get_title_text(friend.title),
          },
        ]
      : []),
    {
      id: "character",
      label: t("cards.friend_scroll_animal"),
      mine: get_character_name(own.character),
      theirs: get_character_name(friend.character),
    },
    ...list_numbers(own, friend),
  ];
  return (
    <table className="w-full max-w-2xl hyphens-auto">
      <caption className="sr-only">{t("cards.friend_table_caption")}</caption>
      <thead>
        <tr className="align-bottom">
          <td />
          <th
            scope="col"
            className="px-2 pb-1 text-start font-extrabold"
          >
            {t("cards.friend_table_you")}
          </th>
          <th
            scope="col"
            className="ps-2 pb-1 text-start font-extrabold"
          >
            {t("cards.friend_table_friend")}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ id, label, mine, theirs }) => (
          <tr
            key={id}
            className="border-t-2 border-black/15 align-top"
          >
            <th
              scope="row"
              className="py-2 pe-2 text-start text-sm/6 font-medium"
            >
              {label}
            </th>
            <td className="px-2 py-2 font-bold">{mine}</td>
            <td className="py-2 ps-2 font-bold">{theirs}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type Link_Status = "idle" | "share_failed" | "copied" | "copy_failed";

const LINK_MESSAGES: Record<Link_Status, string> = {
  idle: "",
  share_failed: t("cards.friend_link_share_failed"),
  copied: t("cards.copied"),
  copy_failed: t("cards.friend_link_copy_failed"),
};

function Send_Link({ context, is_answer }: { context: Image_Context; is_answer: boolean }) {
  const [has_how_much, set_has_how_much] = useState(true);
  const [status, set_status] = useState<Link_Status>("idle");
  const list_id = useId();
  const numbers = get_friend_numbers(context, has_how_much);
  const link = `${SITE_URL}${localize_path(get_language(), "/")}${create_friend_hash(numbers)}`;
  const can_share = typeof navigator.share === "function";
  const items = [
    ...(numbers.title
      ? [{ id: "title", label: t("cards.friend_scroll_title"), mine: get_title_text(numbers.title) }]
      : []),
    { id: "character", label: t("cards.friend_scroll_animal"), mine: get_character_name(numbers.character) },
    ...list_numbers(numbers),
  ];

  const handle_share = async () => {
    try {
      await navigator.share({ text: t("cards.friend_share_text"), url: link });
      set_status("idle");
    } catch (error) {
      const is_cancelled = error instanceof DOMException && error.name === "AbortError";
      set_status(is_cancelled ? "idle" : "share_failed");
    }
  };

  const handle_copy = async () => {
    const result = await copy_text(link);
    set_status(result === "copied" ? "copied" : "copy_failed");
  };

  return (
    <div className="grid max-w-[65ch] gap-3">
      <p id={list_id}>{is_answer ? t("cards.friend_link_text_answer") : t("cards.friend_link_text")}</p>
      <ul
        aria-labelledby={list_id}
        className="grid list-disc gap-1 ps-5 font-medium"
      >
        {items.map(({ id, label, mine }) => (
          <li key={id}>{t("cards.friend_link_item", { label, value: mine })}</li>
        ))}
      </ul>
      {context.stats.watch && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
          <input
            type="checkbox"
            checked={has_how_much}
            onChange={(event) => set_has_how_much(event.target.checked)}
            className="size-5 shrink-0 accent-black"
          />
          {t("cards.friend_link_how_much")}
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        {can_share && (
          <Story_Button
            variant="ink"
            onClick={() => void handle_share()}
          >
            <Share aria-hidden="true" />
            {t("cards.friend_link_share")}
          </Story_Button>
        )}
        <Story_Button
          variant={can_share ? "paper" : "ink"}
          onClick={() => void handle_copy()}
        >
          {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {t("cards.friend_link_copy")}
        </Story_Button>
      </div>
      <p
        role="status"
        className="text-sm font-medium empty:hidden"
      >
        {LINK_MESSAGES[status]}
      </p>
    </div>
  );
}

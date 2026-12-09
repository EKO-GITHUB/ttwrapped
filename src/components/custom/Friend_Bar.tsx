"use client";

import { t } from "@/i18n/texts";
import { get_character_name } from "@/stores/story/characters";
import { list_numbers } from "@/stores/story/friend_numbers";
import { get_title_text } from "@/stores/story/scroll_title";
import { useData_store } from "@/stores/useData_store";

/** On the home page for somebody who opened a link from a friend. */
export default function Friend_Bar() {
  const friend = useData_store((state) => state.friend);
  const is_link_damaged = useData_store((state) => state.is_friend_link_damaged);

  if (is_link_damaged) {
    return (
      <p
        data-bar
        className="rounded-xl border border-border bg-card p-4 font-medium text-foreground"
      >
        {t("cards.friend_bar_damaged")}
      </p>
    );
  }
  if (!friend) return null;

  const numbers = [
    { id: "character", label: t("cards.friend_scroll_animal"), mine: get_character_name(friend.character) },
    ...list_numbers(friend),
  ];

  return (
    <section
      data-bar
      aria-labelledby="friend-bar-heading"
      className="grid gap-3 rounded-xl border border-border bg-card p-4"
    >
      <div className="grid gap-1">
        <h2
          id="friend-bar-heading"
          className="text-lg font-semibold text-foreground"
        >
          {friend.title
            ? t("cards.friend_bar_heading_title", { title: get_title_text(friend.title) })
            : t("cards.friend_bar_heading")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("cards.friend_bar_text")}</p>
      </div>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {numbers.map(({ id, label, mine }) => (
          <div
            key={id}
            className="flex flex-wrap justify-between gap-x-3 text-sm"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium text-foreground">{mine}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

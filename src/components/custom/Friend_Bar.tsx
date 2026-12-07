"use client";

import { CHARACTERS } from "@/stores/story/characters";
import { list_numbers } from "@/stores/story/friend_numbers";
import { SCROLL_TITLES } from "@/stores/story/scroll_title";
import { useData_store } from "@/stores/useData_store";

/** On the home page for somebody who opened a link from a friend. */
export default function Friend_Bar() {
  const friend = useData_store((state) => state.friend);
  const is_link_damaged = useData_store((state) => state.is_friend_link_damaged);

  if (is_link_damaged) {
    return (
      <p className="rounded-xl border border-border bg-card p-4 font-medium text-foreground">
        This link from a friend is incomplete. Ask them to send it again.
      </p>
    );
  }
  if (!friend) return null;

  return (
    <section
      aria-labelledby="friend-bar-heading"
      className="grid gap-3 rounded-xl border border-border bg-card p-4"
    >
      <div className="grid gap-1">
        <h2
          id="friend-bar-heading"
          className="text-lg font-semibold text-foreground"
        >
          {friend.title
            ? `Your friend's scroll title: ${SCROLL_TITLES[friend.title]}.`
            : "A friend sent you their numbers."}{" "}
          And yours?
        </h2>
        <p className="text-sm text-muted-foreground">
          Open your own file to see both side by side. If you have to get it from TikTok first, open your friend&apos;s
          link again when you have it.
        </p>
      </div>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {[{ label: "Scroll animal", mine: CHARACTERS[friend.character].name }, ...list_numbers(friend)].map(
          ({ label, mine }) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-x-3 text-sm"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium text-foreground">{mine}</dd>
            </div>
          ),
        )}
      </dl>
    </section>
  );
}

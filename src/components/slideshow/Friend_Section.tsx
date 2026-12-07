"use client";

import { Check, Copy, Share } from "lucide-react";
import { useId, useState } from "react";
import { Story_Button } from "@/components/slideshow/Story_Button";
import { copy_text } from "@/components/slideshow/share_image";
import { SITE_URL } from "@/lib/page_metadata";
import { CHARACTERS, Character_Id } from "@/stores/story/characters";
import { Friend_Numbers, create_friend_link, get_friend_numbers, list_numbers } from "@/stores/story/friend_numbers";
import { SCROLL_TITLES } from "@/stores/story/scroll_title";
import { Story_Stats } from "@/stores/story/story_types";
import { useData_store } from "@/stores/useData_store";

/** The numbers of a friend who sent a link, beside the person's own, and a link to send back. */
export function Friend_Section({ stats, character }: { stats: Story_Stats; character: Character_Id }) {
  const friend = useData_store((state) => state.friend);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const own = get_friend_numbers(stats, character, true);
  if (is_demo_mode && !friend) return null;

  return (
    <section
      aria-labelledby="friend-heading"
      className="grid gap-4 rounded-2xl border-3 border-black bg-white p-5"
    >
      <h2
        id="friend-heading"
        className="text-xl font-extrabold"
      >
        {friend ? "You and your friend" : "Compare with a friend"}
      </h2>
      {friend && (
        <Comparison
          own={own}
          friend={friend}
        />
      )}
      {!is_demo_mode && (
        <Send_Link
          stats={stats}
          character={character}
          is_answer={friend !== null}
        />
      )}
    </section>
  );
}

function Comparison({ own, friend }: { own: Friend_Numbers; friend: Friend_Numbers }) {
  const rows = [
    ...(own.title && friend.title
      ? [{ label: "Scroll title", mine: SCROLL_TITLES[own.title], theirs: SCROLL_TITLES[friend.title] }]
      : []),
    { label: "Scroll animal", mine: CHARACTERS[own.character].name, theirs: CHARACTERS[friend.character].name },
    ...list_numbers(own, friend),
  ];
  return (
    <table className="w-full max-w-2xl text-left">
      <caption className="sr-only">Your numbers and your friend&apos;s</caption>
      <thead>
        <tr className="align-bottom">
          <td />
          <th
            scope="col"
            className="px-2 pb-1 font-extrabold"
          >
            You
          </th>
          <th
            scope="col"
            className="pb-1 pl-2 font-extrabold"
          >
            Friend
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, mine, theirs }) => (
          <tr
            key={label}
            className="border-t-2 border-black/15 align-top"
          >
            <th
              scope="row"
              className="py-2 pr-2 text-sm/6 font-medium"
            >
              {label}
            </th>
            <td className="px-2 py-2 font-bold">{mine}</td>
            <td className="py-2 pl-2 font-bold">{theirs}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Send_Link({
  stats,
  character,
  is_answer,
}: {
  stats: Story_Stats;
  character: Character_Id;
  is_answer: boolean;
}) {
  const [has_how_much, set_has_how_much] = useState(true);
  const [message, set_message] = useState("");
  const list_id = useId();
  const numbers = get_friend_numbers(stats, character, has_how_much);
  const link = create_friend_link(SITE_URL, numbers);
  const can_share = typeof navigator.share === "function";

  const handle_share = async () => {
    try {
      await navigator.share({ url: link });
      set_message("");
    } catch (error) {
      const is_cancelled = error instanceof DOMException && error.name === "AbortError";
      set_message(is_cancelled ? "" : "That didn't work. Copy the link instead.");
    }
  };

  const handle_copy = async () => {
    const result = await copy_text(link);
    set_message(result === "copied" ? "Copied. Paste it into a chat." : "This browser doesn't allow copying.");
  };

  return (
    <div className="grid max-w-[65ch] gap-3">
      <p id={list_id}>
        {is_answer ? "Send a link back, so your friend sees both too." : "Send a link with a few of your numbers."} Your
        friend opens it, then their own file, and sees both side by side. This is all it says about you:
      </p>
      <ul
        aria-labelledby={list_id}
        className="grid list-disc gap-1 pl-5 font-medium"
      >
        {numbers.title && <li>Scroll title: {SCROLL_TITLES[numbers.title]}</li>}
        <li>Scroll animal: {CHARACTERS[character].name}</li>
        {list_numbers(numbers).map(({ label, mine }) => (
          <li key={label}>
            {label}: {mine}
          </li>
        ))}
      </ul>
      {stats.watch && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
          <input
            type="checkbox"
            checked={has_how_much}
            onChange={(event) => set_has_how_much(event.target.checked)}
            className="size-5 shrink-0 accent-black"
          />
          Say how much I watch
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        {can_share && (
          <Story_Button
            variant="ink"
            onClick={() => void handle_share()}
          >
            <Share aria-hidden="true" />
            Share the link
          </Story_Button>
        )}
        <Story_Button
          variant={can_share ? "paper" : "ink"}
          onClick={() => void handle_copy()}
        >
          {message.startsWith("Copied") ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          Copy the link
        </Story_Button>
      </div>
      <p
        role="status"
        className="text-sm font-medium empty:hidden"
      >
        {message}
      </p>
    </div>
  );
}

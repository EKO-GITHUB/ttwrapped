"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Image_Context, get_card_fact_choice } from "@/components/slideshow/story_images";
import { t } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import {
  CARD_FACT_IDS,
  Card_Fact_Id,
  Card_Kind,
  MAX_CARD_FACTS,
  get_card_fact_ids,
  get_card_fact_label,
} from "@/stores/story/card_facts";
import { useData_store } from "@/stores/useData_store";

/** Which facts are on a card. A card without totals only offers facts that don't say how much. */
export function Card_Switches({ kind, context }: { kind: Card_Kind; context: Image_Context }) {
  const set_card_facts = useData_store((state) => state.set_card_facts);
  const set_shows_name = useData_store((state) => state.set_shows_name);
  const chosen = get_card_fact_choice(kind, context);
  const is_full = chosen.length >= MAX_CARD_FACTS;
  const [refused, set_refused] = useState<Card_Fact_Id | null>(null);

  const handle_toggle = (id: Card_Fact_Id) => {
    const is_on = chosen.includes(id);
    const is_refused = !is_on && is_full;
    set_refused(is_refused ? id : null);
    if (is_refused) return;
    const next = is_on ? chosen.filter((other) => other !== id) : [...chosen, id];
    set_card_facts(
      kind,
      CARD_FACT_IDS.filter((other) => next.includes(other)),
    );
  };

  return (
    <details className="rounded-lg border">
      <summary className="flex min-h-11 cursor-pointer items-center px-4 font-medium">
        {t("cards.switches_heading")}
      </summary>
      <p
        id="card-room"
        className="px-4 pb-2 text-sm text-muted-foreground"
      >
        {t("cards.switches_room", { count: MAX_CARD_FACTS })}
      </p>
      <ul className="grid px-2 pb-2">
        {get_card_fact_ids(kind, context.stats, context.slide_ids).map((id) => {
          const is_on = chosen.includes(id);
          const is_blocked = !is_on && is_full;
          return (
            <li key={id}>
              <Card_Switch
                label={get_card_fact_label(id)}
                is_on={is_on}
                is_blocked={is_blocked}
                hint={refused === id ? t("cards.switches_full") : undefined}
                on_toggle={() => handle_toggle(id)}
              />
            </li>
          );
        })}
        {context.stats.username && !context.is_demo_mode && (
          <li className="mt-1 border-t pt-1">
            <Card_Switch
              label={t("cards.switches_my_name", { username: `@${context.stats.username}` })}
              is_on={context.shows_name}
              on_toggle={() => set_shows_name(!context.shows_name)}
            />
          </li>
        )}
      </ul>
    </details>
  );
}

function Card_Switch({
  label,
  is_on,
  is_blocked = false,
  hint,
  on_toggle,
}: {
  label: string;
  is_on: boolean;
  is_blocked?: boolean;
  hint?: string;
  on_toggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={is_on}
      aria-disabled={is_blocked}
      aria-describedby={is_blocked ? "card-room" : undefined}
      onClick={on_toggle}
      className={cn(
        "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-start outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid",
        is_blocked && "cursor-not-allowed text-muted-foreground",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-md border-2",
          is_on ? "border-black bg-black text-white" : "border-input",
        )}
      >
        {is_on && <Check className="size-4" />}
      </span>
      <span className="min-w-0 wrap-anywhere">{label}</span>
      <span
        role="status"
        className="ms-auto text-end text-sm font-medium text-foreground"
      >
        {hint}
      </span>
    </button>
  );
}

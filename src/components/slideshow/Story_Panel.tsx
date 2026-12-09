"use client";

import { Slide_Question } from "@/components/slideshow/Slide_Question";
import { Slide_Button, Slide_Link, Story_Slide } from "@/components/slideshow/Story_Slide";
import { get_tiktok_link } from "@/components/slideshow/get_tiktok_link";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { SLIDE_REGISTRY } from "@/components/slideshow/slide_registry";
import { useOpen_Slide } from "@/components/slideshow/useStory";
import { t } from "@/i18n/texts";
import { cn } from "@/lib/utils";
import { Slide_Id } from "@/stores/slide_sources";
import { get_private_texts, get_search_ends_sentence, get_top_chat_sentence } from "@/stores/story/slide_copy";
import { Guess, Slide_Copy, Story_Stats } from "@/stores/story/story_types";
import { USAGE_STUDY } from "@/stores/story/usage_study";
import { useData_store } from "@/stores/useData_store";

type Story_Panel_Props = {
  id: Slide_Id;
  stats: Story_Stats;
  art?: HTMLImageElement;
  /** Where it is while slides move: the current one, or the one before, after or behind it. */
  place: "current" | "before" | "after" | "behind";
  is_moving: boolean;
  /** Seen through a window that grows from a part of the slide before. */
  is_opening: boolean;
  /** Pulled in by a finger but not opened yet: its movement and its text wait. */
  is_ahead: boolean;
  is_paused: boolean;
  /** Opened while the story was paused or by going back: everything is there at once. */
  starts_still: boolean;
  font_state: string;
  on_answer: (guess: Guess) => void;
  on_private_choice: (is_uncovered: boolean) => void;
  /** null before the last slide. */
  on_finish: (() => void) | null;
  on_open_link: () => void;
  on_see_others: () => void;
};

const PLACES = {
  before: "translate-y-[calc(var(--slide-offset,0px)-100%)]",
  current: "translate-y-(--slide-offset)",
  after: "translate-y-[calc(var(--slide-offset,0px)+100%)]",
  behind: "",
};

/** A slide or its question, as large as the frame. Only the current one can be used. */
export function Story_Panel({
  id,
  stats,
  art,
  place,
  is_moving,
  is_opening,
  is_ahead,
  is_paused,
  starts_still,
  font_state,
  on_answer,
  on_private_choice,
  on_finish,
  on_open_link,
  on_see_others,
}: Story_Panel_Props) {
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const { copy, question, guess, is_revealed, is_choice } = useOpen_Slide(id, stats);
  const definition = SLIDE_REGISTRY[id];

  return (
    <div
      inert={place !== "current"}
      className={cn(
        "pointer-events-none absolute inset-0",
        PLACES[place],
        is_moving && "will-change-transform",
        is_opening && "[clip-path:var(--slide-window)]",
      )}
      // Otherwise the frame has the color, so the focus rings of the tap zones below can be seen.
      style={is_moving ? { backgroundColor: definition.ground } : undefined}
    >
      {question ? (
        <Slide_Question
          id={id}
          copy={question}
          stats={stats}
          on_answer={on_answer}
        />
      ) : (
        <Story_Slide
          id={id}
          definition={definition}
          copy={is_revealed && id === "searches" ? { ...copy, note: undefined } : copy}
          stats={stats}
          art={art}
          terms={is_revealed && id === "searches" ? stats.searches?.top.map(({ term }) => term) : undefined}
          guess={guess}
          is_ahead={is_ahead}
          is_paused={is_paused}
          starts_still={starts_still}
          font_state={font_state}
          revealed={
            is_revealed && (
              <Revealed
                id={id}
                stats={stats}
              />
            )
          }
          action={
            <Slide_Action
              id={id}
              copy={copy}
              stats={stats}
              is_demo_mode={is_demo_mode}
              is_choice={is_choice}
              is_revealed={is_revealed}
              on_private_choice={on_private_choice}
              on_finish={on_finish}
              on_open_link={on_open_link}
              on_see_others={on_see_others}
            />
          }
        />
      )}
      {is_opening && (
        <div
          className="absolute inset-0 opacity-(--slide-closed)"
          style={{ backgroundColor: PALETTE.red }}
        />
      )}
    </div>
  );
}

/** What a slide lets people do: open a video of theirs or the study, show what is covered, see other characters, or go on. */
function Slide_Action({
  id,
  copy,
  stats,
  is_demo_mode,
  is_choice,
  is_revealed,
  on_private_choice,
  on_finish,
  on_open_link,
  on_see_others,
}: {
  id: Slide_Id;
  copy: Slide_Copy;
  stats: Story_Stats;
  is_demo_mode: boolean;
  is_choice: boolean;
  is_revealed: boolean;
  on_private_choice: (is_uncovered: boolean) => void;
  /** null before the last slide. */
  on_finish: (() => void) | null;
  on_open_link: () => void;
  on_see_others: () => void;
}) {
  const color = "var(--action)";
  const text_color = "var(--action-text)";
  const actions = copy.actions ?? {};
  const href = is_demo_mode && id !== "crowd" ? null : get_slide_link(id, stats);

  if (actions.open && href) {
    return (
      <Slide_Link
        href={href}
        color={color}
        text_color={text_color}
        on_use={on_open_link}
      >
        {actions.open}
      </Slide_Link>
    );
  }
  if (actions.private) {
    const { show, keep, hide } = actions.private;
    return (
      <div className="flex flex-wrap gap-2">
        <Slide_Button
          color={color}
          text_color={text_color}
          on_use={() => on_private_choice(!is_revealed)}
        >
          {is_revealed ? hide : show}
        </Slide_Button>
        {is_choice && (
          <Slide_Button
            color={PALETTE.paper}
            text_color={PALETTE.ink}
            on_use={() => on_private_choice(false)}
          >
            {keep}
          </Slide_Button>
        )}
      </div>
    );
  }
  if (on_finish || actions.others) {
    return (
      <div className="flex flex-wrap gap-2">
        {on_finish && (
          <Slide_Button
            color={color}
            text_color={text_color}
            on_use={on_finish}
          >
            {t("player.see_cards")}
          </Slide_Button>
        )}
        {actions.others && (
          <Slide_Button
            color={PALETTE.paper}
            text_color={PALETTE.ink}
            on_use={on_see_others}
          >
            {actions.others}
          </Slide_Button>
        )}
      </div>
    );
  }
  return null;
}

/** Names, search terms and what somebody wrote are only in the page once they asked for them. */
function Revealed({ id, stats }: { id: Slide_Id; stats: Story_Stats }) {
  if (id === "comments") {
    return (
      <div role="status">
        {get_private_texts(id, stats).map((text, index) => (
          <p
            key={index}
            className="text-pretty break-words"
          >
            {text}
          </p>
        ))}
      </div>
    );
  }
  if (id === "chats") {
    const sentence = get_top_chat_sentence(stats);
    return (
      sentence && (
        <p
          role="status"
          className="break-words"
        >
          {sentence.before}
          <strong className="font-extrabold">{sentence.username}</strong>
          {sentence.after}
        </p>
      )
    );
  }
  if (id === "searches") {
    return (
      <>
        <p className="break-words">{get_search_ends_sentence(stats)}</p>
        <ol className="sr-only group-data-[has-picture=false]/slide:not-sr-only">
          {stats.searches?.top.map(({ term, days }) => (
            <li key={term}>{t("player.search_term", { term, count: days })}</li>
          ))}
        </ol>
      </>
    );
  }
  return null;
}

function get_slide_link(id: Slide_Id, { watch, likes }: Story_Stats) {
  if (id === "crowd") return USAGE_STUDY.link;
  if (id === "age") return get_tiktok_link(watch?.age.oldest?.link);
  if (id === "likes") return get_tiktok_link(likes?.oldest?.link);
  if (id === "again") return get_tiktok_link(watch?.comeback?.link);
  return id === "day" ? get_tiktok_link(watch?.busiest_day.first_link) : null;
}

"use client";

import { useMemo } from "react";
import { Slide_Id } from "@/stores/slide_sources";
import { get_characters } from "@/stores/story/characters";
import { get_time_options } from "@/stores/story/number_text";
import { get_private_texts, get_slide_copy } from "@/stores/story/slide_copy";
import { Story_Stats, Voice } from "@/stores/story/story_types";
import { useData_store } from "@/stores/useData_store";

/** The characters that fit the file and the one being shown: the first, unless the person picked another. */
export function useCharacter(stats: Story_Stats) {
  const picked_character = useData_store((state) => state.picked_character);
  const characters = useMemo(() => get_characters(stats), [stats]);
  return { characters, character: picked_character ?? characters[0]! };
}

/** What a slide says, on screen ("you") or on its image ("me"). */
export function useSlide_Copy(id: Slide_Id, stats: Story_Stats, voice: Voice) {
  const guess = useData_store((state) => state.time_guess);
  const { characters, character } = useCharacter(stats);
  return useMemo(
    () => get_slide_copy(id, stats, { voice, guess, characters, character }),
    [id, stats, voice, guess, characters, character],
  );
}

/** A slide of the open story, with what the person has answered and uncovered so far. */
export function useOpen_Slide(id: Slide_Id, stats: Story_Stats) {
  const copy = useSlide_Copy(id, stats, "you");
  const time_guess = useData_store((state) => state.time_guess);
  const uncovered_slides = useData_store((state) => state.uncovered_slides);
  const keeps_covered = useData_store((state) => state.keeps_covered);

  const private_texts = copy.actions?.private ? get_private_texts(id, stats) : [];
  const is_revealed = private_texts.length > 0 && uncovered_slides.includes(id);
  return {
    copy,
    /** Not null while the slide asks for a guess. */
    time_options: id === "time" && time_guess === null && stats.watch ? get_time_options(stats.watch) : null,
    guess: id === "time" && typeof time_guess === "number" ? time_guess : undefined,
    private_texts,
    is_revealed,
    is_choice: private_texts.length > 0 && !is_revealed && !keeps_covered,
  };
}

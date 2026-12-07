"use client";

import { useMemo } from "react";
import { Slide_Id } from "@/stores/slide_sources";
import { get_characters } from "@/stores/story/characters";
import { get_slide_copy } from "@/stores/story/slide_copy";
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

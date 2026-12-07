"use client";

import { useEffect, useState } from "react";
import { load_character_art } from "@/components/slideshow/render_image";
import { CHARACTERS, Character_Id } from "@/stores/story/characters";

/** The character's picture once it has loaded; until then, and when it can't load, slides are drawn without it. */
export function useCharacter_Art(id: Character_Id) {
  const [loaded, set_loaded] = useState<{ id: Character_Id; image: HTMLImageElement } | null>(null);

  useEffect(() => {
    let is_gone = false;
    load_character_art(CHARACTERS[id].art).then(
      (image) => {
        if (!is_gone) set_loaded({ id, image });
      },
      () => undefined,
    );
    return () => {
      is_gone = true;
    };
  }, [id]);

  return loaded?.id === id ? loaded.image : undefined;
}

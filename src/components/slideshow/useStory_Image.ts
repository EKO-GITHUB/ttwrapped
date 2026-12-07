"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Image_Context, Image_Target, render_story_image } from "@/components/slideshow/story_images";
import { useCharacter } from "@/components/slideshow/useStory";
import { Story_Stats } from "@/stores/story/story_types";
import { useData_store } from "@/stores/useData_store";

export type Story_Image = { blob: Blob; url: string };

/** Switches can be flipped faster than an image is drawn. */
const WAIT_AFTER_CHANGE = 150;

export function useImage_Context(stats: Story_Stats): Image_Context {
  const slide_ids = useData_store((state) => state.slide_ids);
  const card_facts = useData_store((state) => state.card_facts);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const shows_name = useData_store((state) => state.shows_name);
  const { characters, character } = useCharacter(stats);
  return useMemo(
    () => ({ stats, slide_ids, characters, character, card_facts, shows_name, is_demo_mode }),
    [stats, slide_ids, characters, character, card_facts, shows_name, is_demo_mode],
  );
}

/**
 * The finished image of `target`, drawn before anyone taps Share: browsers only open the share sheet within a few
 * seconds of a tap. While a change is being drawn, the last image stays and `is_current` is false.
 */
export function useStory_Image(target: Image_Target | null, context: Image_Context) {
  const key = target && (target.type === "slide" ? target.id : target.kind);
  const [drawn, set_drawn] = useState<{ key: string; context: Image_Context; image: Story_Image } | null>(null);
  const [failed_key, set_failed_key] = useState<string | null>(null);
  const [attempt, set_attempt] = useState(0);
  const last_key_ref = useRef<string | null>(null);
  const did_fail = failed_key !== null && failed_key === key;

  useEffect(() => {
    if (!target || !key) return;
    let is_gone = false;
    const is_first = last_key_ref.current !== key;
    last_key_ref.current = key;
    const draw = async () => {
      try {
        const blob = await render_story_image(target, context);
        if (is_gone) return;
        set_failed_key(null);
        set_drawn({ key, context, image: { blob, url: URL.createObjectURL(blob) } });
      } catch (error) {
        console.error("Drawing an image failed:", error);
        if (!is_gone) set_failed_key(key);
      }
    };
    const timeout = setTimeout(() => void draw(), is_first ? 0 : WAIT_AFTER_CHANGE);
    return () => {
      is_gone = true;
      clearTimeout(timeout);
    };
  }, [target, key, context, attempt]);

  useEffect(() => {
    if (!did_fail) return;
    const handle_online = () => set_attempt((previous) => previous + 1);
    window.addEventListener("online", handle_online);
    return () => window.removeEventListener("online", handle_online);
  }, [did_fail]);

  const url = drawn?.image.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  return {
    image: drawn && drawn.key === key ? drawn.image : null,
    is_current: drawn?.key === key && drawn?.context === context,
    did_fail,
    retry: () => {
      set_failed_key(null);
      set_attempt((previous) => previous + 1);
    },
  };
}

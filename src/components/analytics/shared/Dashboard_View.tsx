"use client";

import { type ReactNode, type RefObject, createContext, useContext, useEffect, useRef, useState } from "react";
import { day_to_date } from "@/lib/dashboard/calendar_day";
import { format_date } from "@/lib/format";

export const WATCH_HISTORY_SECTION = "watch-history";
export const DIRECT_MESSAGE_SECTION = "direct-message";

type Open_Chat = {
  name: string;
  /** The message to show first, as its place in the chat. */
  message_index: number | null;
  /** Counts the times a chat was opened, so that opening the same one again starts over. */
  opened: number;
};

type Jump_Target = "watched_videos" | "chats" | "chat";

type Dashboard_View = {
  open_sections: string[];
  set_open_sections: (sections: string[]) => void;
  /** What the list of watched videos is searched for. */
  watched_query: string;
  set_watched_query: (query: string) => void;
  open_chat: Open_Chat | null;
  /** Goes back to the list of chats. */
  close_chat: () => void;
  /** Opens the watch history and goes to the videos of one day (see `get_story_day`). */
  show_watched_videos: (day: number) => void;
  /** Opens the direct messages and goes to one chat, or to one message in it. */
  show_chat: (name: string, message_index?: number) => void;
  jump: { target: Jump_Target } | null;
  finish_jump: () => void;
};

const Dashboard_View_Context = createContext<Dashboard_View | null>(null);

/** What is open on the dashboard, so that one part can lead to another: the busiest day to the videos of that day. */
export function Dashboard_View_Provider({ children }: { children: ReactNode }) {
  const [open_sections, set_open_sections] = useState<string[]>([]);
  const [watched_query, set_watched_query] = useState("");
  const [open_chat, set_open_chat] = useState<Open_Chat | null>(null);
  const [jump, set_jump] = useState<Dashboard_View["jump"]>(null);

  const open_section = (section: string) => {
    set_open_sections((previous) => (previous.includes(section) ? previous : [...previous, section]));
  };

  const show_watched_videos = (day: number) => {
    open_section(WATCH_HISTORY_SECTION);
    set_watched_query(format_date(day_to_date(day)));
    set_jump({ target: "watched_videos" });
  };

  const show_chat = (name: string, message_index: number | null = null) => {
    open_section(DIRECT_MESSAGE_SECTION);
    set_open_chat((previous) => ({ name, message_index, opened: (previous?.opened ?? 0) + 1 }));
    set_jump({ target: "chat" });
  };

  const close_chat = () => {
    set_open_chat(null);
    set_jump({ target: "chats" });
  };

  return (
    <Dashboard_View_Context.Provider
      value={{
        open_sections,
        set_open_sections,
        watched_query,
        set_watched_query,
        open_chat,
        close_chat,
        show_watched_videos,
        show_chat,
        jump,
        finish_jump: () => set_jump(null),
      }}
    >
      {children}
    </Dashboard_View_Context.Provider>
  );
}

export function useDashboard_View() {
  const view = useContext(Dashboard_View_Context);
  if (!view) throw new Error("useDashboard_View must be used within <Dashboard_View_Provider>");
  return view;
}

/**
 * Attach the ref to the element a jump leads to; `is_active` picks one of several candidates. It is scrolled into view and focused once its section has finished
 * opening: before that, scrolling would move the content inside the section, which is still cut off.
 */
export function useJump_Target<Element_Type extends HTMLElement>(
  target: Jump_Target,
  is_active = true,
): RefObject<Element_Type | null> {
  const ref = useRef<Element_Type>(null);
  const { jump, finish_jump } = useDashboard_View();

  useEffect(() => {
    const element = ref.current;
    if (!is_active || jump?.target !== target || !element) return;

    let is_current = true;
    void wait_until_open(element).then(() => {
      if (!is_current) return;
      element.scrollIntoView({ block: "start" });
      element.focus({ preventScroll: true });
      finish_jump();
    });
    return () => {
      is_current = false;
    };
  }, [jump, target, is_active, finish_jump]);

  return ref;
}

/** Radix cancels the opening animation and starts it again, so the end of one animation doesn't mean it is open. */
async function wait_until_open(element: HTMLElement) {
  const section = element.closest("[data-slot=accordion-content]");
  const get_running = () => (section?.getAnimations() ?? []).filter(({ playState }) => playState === "running");
  for (let running = get_running(); running.length > 0; running = get_running()) {
    await Promise.allSettled(running.map((animation) => animation.finished));
  }
}

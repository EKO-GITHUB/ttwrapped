"use client";

import { useEffect, useRef } from "react";
import type { View_State } from "@/stores/types";
import { has_results, useData_store } from "@/stores/useData_store";

/**
 * Gives each view its own entry in the browser's history, so Back and Forward go from view to view. The whole app is one page:
 * without this, Back would leave it and the file would have to be chosen again. An entry is only added when somebody opened
 * a view, never in answer to Back, because Chrome skips entries that a page adds on its own.
 */
export function useBack_Button() {
  const view_state = useData_store((state) => state.view_state);
  const is_first_run = useRef(true);

  useEffect(() => {
    const { view_state: shown_view, show_view, ...state } = useData_store.getState();
    const entry_view = get_entry_view();
    const did_come_back = is_first_run.current;
    is_first_run.current = false;
    if (entry_view === shown_view) return;

    const is_after_story = entry_view === "slideshow" && shown_view === "complete";
    if (did_come_back && entry_view !== "upload" && has_results(state)) show_view(entry_view);
    else if (did_come_back || is_after_story) window.history.replaceState({ view: shown_view }, "");
    else window.history.pushState({ view: shown_view }, "");
  }, [view_state]);

  useEffect(() => {
    const handle_pop_state = (event: PopStateEvent) => {
      const { view_state: shown_view, show_view, ...state } = useData_store.getState();
      // A link to a part of the page adds an entry of its own.
      if (event.state === null) {
        window.history.replaceState({ view: shown_view }, "");
        return;
      }
      const entry_view = get_entry_view();
      if (entry_view === "upload") show_view("upload");
      else if (entry_view === shown_view || !has_results(state)) window.history.back();
      else show_view(entry_view);
    };
    window.addEventListener("popstate", handle_pop_state);
    return () => window.removeEventListener("popstate", handle_pop_state);
  }, []);
}

function get_entry_view(): View_State {
  const state = window.history.state as { view?: View_State } | null;
  return state?.view ?? "upload";
}

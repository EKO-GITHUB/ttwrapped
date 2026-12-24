"use client";

import { ArrowLeft, Loader2 } from "lucide-react";
import {
  type ComponentType,
  type ReactElement,
  type ReactNode,
  createElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Error_Display from "@/app/home/error/Error_Display";
import Demo_Button from "@/components/custom/Demo_Button";
import File_Upload from "@/components/custom/File_Upload";
import { In_App_Browser_Hint } from "@/components/custom/In_App_Browser_Hint";
import Request_Bar from "@/components/custom/Request_Bar";
import Resume_Bar from "@/components/custom/Resume_Bar";
import { useLanding } from "@/components/layout/Landing_Page";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useBack_Button } from "@/hooks/useBack_Button";
import { useExport_Period } from "@/hooks/useExport_Period";
import { useTexts } from "@/i18n/Texts_Provider";
import { load_complete, load_dashboard, load_friend_bar, load_slideshow, preload_app } from "@/lib/preload_app";
import { cn, page_container } from "@/lib/utils";
import { is_connection_error } from "@/stores/load_error";
import { read_friend_hash } from "@/stores/story/friend_numbers";
import { has_results, useData_store } from "@/stores/useData_store";
import Header from "./Header";
import Home_Ad from "./Home_Ad";
import Instructions_Section from "./sections/Instructions_Section";

const view_container = cn(page_container, "grid grid-cols-1 gap-4 py-8");

/** As wide as a card needs to be for 65ch of text: that plus its padding and borders, so the text fills the card. */
const info_column = "mx-auto grid w-full max-w-[calc(65ch+3.125rem)] grid-cols-1 gap-4";

const PRIVACY_CARD = "privacy";
/** ttwrapped.com/#demo opens the demo at once, for links from elsewhere. */
const DEMO_HASH = "#demo";

type Card_Choice = { hash: string; value: string };

type TTWrapped_Props = {
  /** What the server writes: cards in the accordion (privacy, open source), and the texts below it. */
  info_cards: ReactNode;
  about: ReactNode;
};

export default function TTWrapped(props: TTWrapped_Props) {
  const landing = useLanding();
  return landing ? <Start {...props} /> : <Private_App {...props} />;
}

function Private_App(props: TTWrapped_Props) {
  const error = useData_store((state) => state.error);
  const view_state = useData_store((state) => state.view_state);
  const is_loading = useData_store((state) => state.is_loading);
  const is_demo_mode = useData_store((state) => state.is_demo_mode);
  const set_friend = useData_store((state) => state.set_friend);
  const location_hash = useLocation_Hash();
  const shown_view = useRef(view_state);

  const is_story_shown = view_state === "slideshow";
  const story = useView(load_slideshow, is_story_shown, is_loading);
  const complete_view = useView(load_complete, view_state === "complete", is_story_shown);
  const dashboard = useView(load_dashboard, view_state === "dashboard", is_story_shown);

  useEffect(() => {
    void preload_app();
  }, []);

  useBack_Button();

  useLayoutEffect(() => {
    if (shown_view.current === view_state) return;
    shown_view.current = view_state;
    window.scrollTo(0, 0);
  }, [view_state]);

  useEffect(() => {
    const friend = read_friend_hash(location_hash);
    if (friend === undefined) return;
    set_friend(friend);
    if (!friend) leave_hash_out_of_address();
  }, [location_hash, set_friend]);

  // Until then, a reload keeps the friend's numbers. Afterwards, whoever copies the address would pass them on as their own.
  const has_own_results = !is_demo_mode && (view_state === "complete" || view_state === "dashboard");
  useEffect(() => {
    if (has_own_results && read_friend_hash(window.location.hash)) leave_hash_out_of_address();
  }, [has_own_results]);

  const is_demo_opening = useDemo_Link(location_hash);

  useEffect(() => {
    if (card_for_hash(location_hash)) {
      document.getElementById(PRIVACY_CARD)?.scrollIntoView({ block: "start" });
    }
  }, [location_hash]);

  if (error) {
    return (
      <div className={cn(page_container, "grid grid-cols-1 gap-6 py-8")}>
        <Header variant="hero" />
        <Error_Display error={error} />
        <div className={info_column}>
          <Instructions_Section />
        </div>
      </div>
    );
  }

  if (view_state === "slideshow") {
    return story ?? <Story_Placeholder />;
  }

  if (is_demo_opening) {
    return (
      <Story_Placeholder>
        <Demo_Loading />
      </Story_Placeholder>
    );
  }

  if (view_state === "complete") {
    return complete_view ?? <Finish_Placeholder />;
  }

  if (view_state === "dashboard") {
    return (
      <div className={view_container}>
        <Dashboard_Header />
        {dashboard ?? <View_Placeholder />}
      </div>
    );
  }

  return <Start {...props} />;
}

function Start({ info_cards, about }: TTWrapped_Props) {
  const landing = useLanding();
  const location_hash = useLocation_Hash();
  const [card_choice, set_card_choice] = useState<Card_Choice | null>(null);
  const open_card = card_choice?.hash === location_hash ? card_choice.value : card_for_hash(location_hash);

  return (
    <div className={cn(page_container, "grid grid-cols-1 gap-12 py-8 wrap-anywhere md:gap-16")}>
      <section className="group/start grid grid-cols-1 gap-6 max-sm:gap-5">
        <Header
          variant="hero"
          className="max-sm:-order-2"
        />
        <In_App_Browser_Hint />
        {!landing && (
          <>
            <Friend_Link />
            <Resume_Bar />
            <Request_Bar />
          </>
        )}
        <File_Upload />
        <Demo_Button />
      </section>

      {landing &&
        (landing.ready ? (
          <Home_Ad unit={landing.unit} />
        ) : (
          <div
            aria-hidden
            className="h-25 sm:h-24"
          />
        ))}

      <div className={info_column}>
        <Instructions_Section />

        <Accordion
          type="single"
          collapsible
          value={open_card}
          onValueChange={(value) => set_card_choice({ hash: location_hash, value })}
          className="space-y-4"
        >
          {info_cards}
        </Accordion>

        {about}
      </div>
    </div>
  );
}

/**
 * Loads a view when it is shown, or already when it `is_needed_soon`: the story while the file is still being read, the
 * rest during the story. Only a view that is shown throws when it can't be loaded, and it is tried again each time it is
 * needed. `next/dynamic` would keep the first failure, and React holds back content that replaces a loading fallback for
 * 300 ms, even when its code has already arrived.
 */
function useView(load: () => Promise<{ default: ComponentType }>, is_shown: boolean, is_needed_soon: boolean) {
  const [view, set_view] = useState<ReactElement | null>(null);
  const [failure, set_failure] = useState<{ error: unknown } | null>(null);
  const is_needed = !view && (is_shown || is_needed_soon);

  useEffect(() => {
    if (!is_needed) return;
    load().then(
      ({ default: View }) => set_view((current) => current ?? createElement(View)),
      (error: unknown) => {
        if (is_shown) set_failure({ error });
      },
    );
  }, [load, is_needed, is_shown]);

  if (failure && is_shown) throw failure.error;
  return view;
}

function Friend_Link() {
  const friend = useData_store((state) => state.friend);
  const is_link_damaged = useData_store((state) => state.is_friend_link_damaged);
  const has_link = friend !== null || is_link_damaged;
  const friend_bar = useView(load_friend_bar_if_online, has_link, false);

  if (!has_link) return null;
  return (
    friend_bar ?? (
      <div
        data-bar
        className={friend ? "h-93.5 sm:h-50.5" : "h-20.5 sm:h-14.5"}
      />
    )
  );
}

/** The page works without it, so a failed connection isn't a reason for an error page. */
async function load_friend_bar_if_online(): Promise<{ default: ComponentType }> {
  try {
    return await load_friend_bar();
  } catch (error) {
    if (!is_connection_error(error)) throw error;
    return { default: () => null };
  }
}

/** Opens the demo for a link with DEMO_HASH, but never in place of results that are open. True until the demo is there. */
function useDemo_Link(location_hash: string) {
  const load_demo_data = useData_store((state) => state.load_demo_data);
  const [is_opening, set_is_opening] = useState(false);

  useEffect(() => {
    if (location_hash !== DEMO_HASH) return;
    leave_hash_out_of_address();
    const state = useData_store.getState();
    if (state.is_loading || has_results(state)) return;

    const open_demo = async () => {
      set_is_opening(true);
      await load_demo_data();
      set_is_opening(false);
    };
    void open_demo();
  }, [location_hash, load_demo_data]);

  return is_opening;
}

function leave_hash_out_of_address() {
  window.history.replaceState(window.history.state, "", window.location.pathname);
}

function Story_Placeholder({ children }: { children?: ReactNode }) {
  return (
    <div className="h-[100dvh]">
      <div className="fixed inset-0 z-[60] grid place-items-center bg-[#FFE03A] story-frame:bg-black">{children}</div>
    </div>
  );
}

function Demo_Loading() {
  const { t } = useTexts();
  return (
    <p
      role="status"
      className="grid justify-items-center gap-3 p-6 text-center font-medium text-black story-frame:text-white"
    >
      <Loader2
        aria-hidden
        className="size-10 animate-spin motion-reduce:animate-none"
      />
      {t("page.upload_wait")}
    </p>
  );
}

function Finish_Placeholder() {
  return <div className="-mb-16 min-h-dvh grow bg-[#A9E6F5]" />;
}

/** Reads the period here and not in TTWrapped, because it goes through every date of the export. */
function Dashboard_Header() {
  const { t } = useTexts();
  const export_period = useExport_Period();
  const go_to_results = useData_store((state) => state.go_to_results);

  return (
    <div className="grid justify-items-start gap-2">
      <Button
        variant="ghost"
        size="sm"
        onClick={go_to_results}
        className="-ms-2 text-muted-foreground pointer-coarse:h-11"
      >
        <ArrowLeft
          aria-hidden
          className="rtl:-scale-x-100"
        />
        {t("page.dashboard_back")}
      </Button>
      <Header
        variant="compact"
        title={t("page.dashboard_title")}
        description={export_period ? t("page.dashboard_period", { period: export_period }) : undefined}
      />
    </div>
  );
}

function View_Placeholder() {
  return <div className="min-h-[100dvh]" />;
}

function card_for_hash(hash: string) {
  return hash === `#${PRIVACY_CARD}` ? PRIVACY_CARD : "";
}

function useLocation_Hash() {
  return useSyncExternalStore(subscribe_to_hash, get_location_hash, get_server_location_hash);
}

function subscribe_to_hash(on_change: () => void) {
  window.addEventListener("hashchange", on_change);
  return () => window.removeEventListener("hashchange", on_change);
}

function get_location_hash() {
  return window.location.hash;
}

function get_server_location_hash() {
  return "";
}

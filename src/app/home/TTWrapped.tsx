"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import Error_Display from "@/app/home/error/Error_Display";
import { Disclaimer } from "@/app/home/sections/Disclaimer";
import { Seo_Info_Section } from "@/app/home/sections/Seo_Info_Section";
import Demo_Button from "@/components/custom/Demo_Button";
import File_Upload from "@/components/custom/File_Upload";
import { Accordion } from "@/components/ui/accordion";
import { useExport_Period } from "@/hooks/useExport_Period";
import { cn, page_container } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";
import Header from "./Header";
import Instructions_Section from "./sections/Instructions_Section";
import Open_Source_Section from "./sections/Open_Source_Section";
import Privacy_Section from "./sections/Privacy_Section";

const view_container = cn(page_container, "grid grid-cols-1 gap-4 py-8");

/** As wide as a card needs to be for 65ch of text: that plus its padding and borders, so the text fills the card. */
const info_column = "mx-auto grid w-full max-w-[calc(65ch+3.125rem)] gap-4";

const PRIVACY_CARD = "privacy";

type Card_Choice = { hash: string; value: string };

const load_slideshow = () => import("@/components/slideshow/Story_Slideshow");
const load_complete = () => import("@/components/slideshow/Slideshow_Complete");
const load_dashboard = () => import("@/components/analytics/Analytics_Dashboard");

const Story_Slideshow = dynamic(load_slideshow, {
  loading: () => (
    <div className="h-[100dvh]">
      <div className="fixed inset-0 z-[60] bg-black" />
    </div>
  ),
});
const Slideshow_Complete = dynamic(load_complete, { loading: View_Placeholder });
const Analytics_Dashboard = dynamic(load_dashboard, { loading: View_Placeholder });

export default function TTWrapped() {
  const error = useData_store((state) => state.error);
  const view_state = useData_store((state) => state.view_state);
  const is_loading = useData_store((state) => state.is_loading);
  const export_period = useExport_Period();
  const location_hash = useLocation_Hash();
  const [card_choice, set_card_choice] = useState<Card_Choice | null>(null);
  const open_card = card_choice?.hash === location_hash ? card_choice.value : card_for_hash(location_hash);

  useEffect(() => {
    if (is_loading) {
      void load_slideshow();
    }
  }, [is_loading]);

  useLayoutEffect(() => {
    if (view_state === "slideshow") {
      window.scrollTo(0, 0);
    }
  }, [view_state]);

  useEffect(() => {
    if (view_state === "slideshow") {
      void load_complete();
      void load_dashboard();
    }
  }, [view_state]);

  useEffect(() => {
    if (card_for_hash(location_hash)) {
      document.getElementById(PRIVACY_CARD)?.scrollIntoView({ block: "start" });
    }
  }, [location_hash]);

  if (error) {
    return (
      <div className={cn(page_container, "grid grid-cols-1 gap-6 py-8")}>
        <Header variant="hero" />
        <Error_Display />
      </div>
    );
  }

  if (view_state === "slideshow") {
    return <Story_Slideshow />;
  }

  if (view_state === "complete") {
    return (
      <div className={view_container}>
        <Header
          variant="compact"
          title="That's a wrap!"
          description="Ready to explore your full analytics?"
          className="mx-auto w-full max-w-lg"
        />
        <Slideshow_Complete />
      </div>
    );
  }

  if (view_state === "dashboard") {
    return (
      <div className={view_container}>
        <Header
          variant="compact"
          title="Your dashboard"
          description={export_period ? `Your export covers ${export_period}` : undefined}
        />
        <Analytics_Dashboard />
      </div>
    );
  }

  return (
    <div className={cn(page_container, "grid grid-cols-1 gap-12 py-8 md:gap-16")}>
      <section className="grid gap-6">
        <Header variant="hero" />
        <File_Upload />
        <Demo_Button />
      </section>

      <div className={info_column}>
        <Instructions_Section />

        <Accordion
          type="single"
          collapsible
          value={open_card}
          onValueChange={(value) => set_card_choice({ hash: location_hash, value })}
          className="space-y-4"
        >
          <Privacy_Section />
          <Open_Source_Section />
        </Accordion>

        <Seo_Info_Section />

        <Disclaimer />
      </div>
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

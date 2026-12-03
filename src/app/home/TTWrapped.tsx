"use client";

import Error_Display from "@/app/home/error/Error_Display";
import { Disclaimer } from "@/app/home/sections/Disclaimer";
import { Seo_Info_Section } from "@/app/home/sections/Seo_Info_Section";
import Demo_Button from "@/components/custom/Demo_Button";
import File_Upload from "@/components/custom/File_Upload";
import { Accordion } from "@/components/ui/accordion";
import { useData_store } from "@/stores/useData_store";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect } from "react";
import Header from "./Header";
import Instructions_Section from "./sections/Instructions_Section";
import Open_Source_Section from "./sections/Open_Source_Section";
import Privacy_Section from "./sections/Privacy_Section";
import Tech_Stack_Section from "./sections/Tech_Stack_Section";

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

  if (error) {
    return (
      <div className="container mx-auto grid max-w-6xl gap-4 p-8">
        <Header />
        <Error_Display />
      </div>
    );
  }

  if (view_state === "slideshow") {
    return <Story_Slideshow />;
  }

  if (view_state === "complete") {
    return (
      <div className="container mx-auto grid max-w-6xl gap-4 p-8">
        <Header />
        <Slideshow_Complete />
      </div>
    );
  }

  if (view_state === "dashboard") {
    return (
      <div className="container mx-auto grid max-w-6xl gap-4 p-8">
        <Header />
        <Analytics_Dashboard />
      </div>
    );
  }

  return (
    <div className="container mx-auto grid max-w-6xl gap-4 p-8">
      <Header />

      <File_Upload />

      <Demo_Button />

      <Instructions_Section />

      <Accordion
        type="single"
        collapsible
        defaultValue="privacy"
        className="space-y-4"
      >
        <Privacy_Section />
        <Tech_Stack_Section />
        <Open_Source_Section />
      </Accordion>

      <Seo_Info_Section />

      <Disclaimer />
    </div>
  );
}

function View_Placeholder() {
  return <div className="min-h-[100dvh]" />;
}

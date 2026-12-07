"use client";

import { Loader2, Package } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Story_Button } from "@/components/slideshow/Story_Button";
import { draw_tile } from "@/components/slideshow/render_image";
import {
  Image_Context,
  Image_Target,
  get_card_kinds,
  get_image_name,
  render_story_image,
} from "@/components/slideshow/story_images";
import { save_file } from "@/lib/save_file";
import { STAT_SLIDE_SOURCES, Slide_Id } from "@/stores/slide_sources";
import { Story_Stats } from "@/stores/story/story_types";

type Picture_Grid_Props = { context: Image_Context; art?: HTMLImageElement; on_open: (target: Image_Target) => void };

const TILE_WIDTH = 160;
const TILE_HEIGHT = 200;

/** Every slide as a picture to share, and all of them in one file. */
export function Picture_Grid({ context, art, on_open }: Picture_Grid_Props) {
  return (
    <section
      aria-labelledby="pictures-heading"
      className="grid gap-4"
    >
      <h2
        id="pictures-heading"
        className="text-xl font-extrabold"
      >
        All your pictures
      </h2>
      <ul className="grid grid-cols-3 gap-3 min-[900px]:grid-cols-6 sm:grid-cols-4">
        {context.slide_ids.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => on_open({ type: "slide", id })}
              className="grid w-full cursor-pointer gap-1.5 rounded-xl text-center text-sm font-bold outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#232158] focus-visible:outline-solid"
            >
              <Picture_Tile
                id={id}
                stats={context.stats}
                art={art}
              />
              {get_slide_label(id)}
            </button>
          </li>
        ))}
      </ul>
      <Download_All context={context} />
    </section>
  );
}

function Picture_Tile({ id, stats, art }: { id: Slide_Id; stats: Story_Stats; art?: HTMLImageElement }) {
  const canvas_ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvas_ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = TILE_WIDTH * 2;
    canvas.height = TILE_HEIGHT * 2;
    ctx.scale(2, 2);
    draw_tile(ctx, { id, stats, art, w: TILE_WIDTH, h: TILE_HEIGHT });
  }, [id, stats, art]);

  return (
    <canvas
      ref={canvas_ref}
      aria-hidden="true"
      className="aspect-[4/5] w-full rounded-xl border-3 border-[#232158]"
    />
  );
}

type Download_State = { status: "idle" | "saved" | "failed" } | { status: "running"; drawn: number; total: number };

/** One ZIP, because browsers block a page that starts many downloads at once. */
function Download_All({ context }: { context: Image_Context }) {
  const [state, set_state] = useState<Download_State>({ status: "idle" });
  const run_ref = useRef<AbortController | null>(null);
  const is_running = state.status === "running";

  useEffect(() => () => run_ref.current?.abort(), []);

  const handle_click = async () => {
    if (is_running) return;
    const run = new AbortController();
    run_ref.current = run;
    const targets: Image_Target[] = [
      ...get_card_kinds(context).map((kind) => ({ type: "card" as const, kind })),
      ...context.slide_ids.map((id) => ({ type: "slide" as const, id })),
    ];

    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      for (const [index, target] of targets.entries()) {
        if (run.signal.aborted) return;
        set_state({ status: "running", drawn: index + 1, total: targets.length });
        const number = String(index + 1).padStart(2, "0");
        zip.file(`${number}-${get_image_name(target)}`, await render_story_image(target, context));
      }
      const blob = await zip.generateAsync({ type: "blob" });
      if (run.signal.aborted) return;
      save_file(blob, "tiktok-pictures.zip");
      set_state({ status: "saved" });
    } catch (error) {
      console.error("Drawing all pictures failed:", error);
      if (!run.signal.aborted) set_state({ status: "failed" });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Story_Button
        onClick={() => void handle_click()}
        aria-disabled={is_running}
        aria-busy={is_running}
      >
        {is_running ? (
          <Loader2
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          <Package aria-hidden="true" />
        )}
        Download all as a ZIP
      </Story_Button>
      <p
        role="status"
        className="font-medium"
      >
        {state.status === "running" && `Drawing ${state.drawn} of ${state.total}`}
        {state.status === "saved" && "Your download has started."}
        {state.status === "failed" && "That didn't work. Try again, or save single pictures."}
      </p>
    </div>
  );
}

function get_slide_label(id: Slide_Id) {
  return STAT_SLIDE_SOURCES.find((slide) => slide.id === id)?.label ?? "Cover";
}

import { Story_Button } from "@/components/slideshow/Story_Button";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { londrina } from "@/lib/fonts";
import { pluralize } from "@/lib/format";
import { Story_Stats } from "@/stores/story/story_types";
import { useData_store } from "@/stores/useData_store";

type Slideshow_Validation_Error_Props = {
  stats: Story_Stats | null;
  /** Parts that are missing or in an unexpected format. */
  affected_areas: string[];
  /** Parts the slides read that the export has empty. */
  empty_areas: string[];
};

/** Shown instead of the story when no slide is left: because parts couldn't be read, or because there is too little. */
export function Slideshow_Validation_Error({ stats, affected_areas, empty_areas }: Slideshow_Validation_Error_Props) {
  const go_to_dashboard = useData_store((state) => state.go_to_dashboard);
  const has_unreadable = affected_areas.length > 0;
  const counts = stats ? get_counts(stats) : [];
  const is_too_small = !has_unreadable && counts.length > 0;

  return (
    <div
      className="-mb-16 flex grow flex-col items-center justify-center px-4 py-12 text-[#232158]"
      style={{ backgroundColor: PALETTE.peach }}
    >
      <div className="grid w-full max-w-lg justify-items-start gap-5">
        <h1
          className="text-4xl leading-none font-black text-balance sm:text-5xl"
          style={{ fontFamily: londrina.style.fontFamily }}
        >
          {is_too_small ? "There isn't enough in this file for a story" : "This file can't be turned into a story"}
        </h1>

        {is_too_small ? (
          <>
            <Area_List
              title="Here is what it has:"
              areas={counts}
            />
            <p>If you expected more, request a new file from TikTok.</p>
          </>
        ) : (
          <>
            {has_unreadable && (
              <>
                <Area_List
                  title="Missing or in an unexpected format:"
                  areas={affected_areas}
                />
                <p>
                  This usually means TikTok changed its export format, or the file was modified or is not a TikTok data
                  export.
                </p>
              </>
            )}
            {empty_areas.length > 0 && (
              <>
                <Area_List
                  title="Empty in your export:"
                  areas={empty_areas}
                />
                <p>
                  TikTok leaves a part empty when it has nothing to export for it. If you expected data there, request a
                  new export from TikTok.
                </p>
              </>
            )}
          </>
        )}

        <Story_Button
          variant="ink"
          onClick={go_to_dashboard}
        >
          Open the dashboard
        </Story_Button>
        <p className="text-sm">The dashboard still shows every part of your export that could be read.</p>
      </div>
    </div>
  );
}

function Area_List({ title, areas }: { title: string; areas: string[] }) {
  return (
    <div className="grid w-full gap-2">
      <p className="font-medium">{title}</p>
      <ul className="flex flex-wrap gap-2">
        {areas.map((area) => (
          <li
            key={area}
            className="rounded-full border-2 border-[#232158] bg-white px-3 py-1 font-semibold"
          >
            {area}
          </li>
        ))}
      </ul>
    </div>
  );
}

function get_counts({ watch, likes, comments, searches, chats, saves, posts }: Story_Stats) {
  const counts: [number | null | undefined, string, string][] = [
    [watch?.count, "video", "videos"],
    [likes?.count, "like", "likes"],
    [comments?.count, "comment", "comments"],
    [searches?.count, "search", "searches"],
    [chats?.messages, "message", "messages"],
    [saves, "saved video", "saved videos"],
    [posts, "post", "posts"],
  ];
  return counts.flatMap(([count, one, many]) => (count ? [pluralize(count, one, many)] : []));
}

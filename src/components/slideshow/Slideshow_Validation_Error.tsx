import { Story_Button } from "@/components/slideshow/Story_Button";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { Text_Key } from "@/i18n/messages";
import { t } from "@/i18n/texts";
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
      className="-mb-16 flex grow flex-col items-center justify-center px-4 py-12 text-black"
      style={{ backgroundColor: PALETTE.sky }}
    >
      <div className="grid w-full max-w-lg justify-items-start gap-5">
        <h1 className="text-4xl leading-none font-black text-balance font-stretch-condensed sm:text-5xl">
          {is_too_small ? t("cards.no_story_heading_too_small") : t("cards.no_story_heading")}
        </h1>

        {is_too_small ? (
          <>
            <Item_List
              title={t("cards.no_story_counts")}
              items={counts}
            />
            <p>{t("cards.no_story_request_again")}</p>
          </>
        ) : (
          <>
            {has_unreadable && (
              <>
                <Item_List
                  title={t("cards.no_story_unreadable")}
                  items={affected_areas.map(to_item)}
                />
                <p>{t("cards.no_story_unreadable_text")}</p>
              </>
            )}
            {empty_areas.length > 0 && (
              <>
                <Item_List
                  title={t("cards.no_story_empty")}
                  items={empty_areas.map(to_item)}
                />
                <p>{t("cards.no_story_empty_text")}</p>
              </>
            )}
          </>
        )}

        <Story_Button
          variant="ink"
          onClick={go_to_dashboard}
        >
          {t("cards.open_dashboard")}
        </Story_Button>
        <p className="text-sm">{t("cards.no_story_dashboard")}</p>
      </div>
    </div>
  );
}

type Item = { id: string; text: string };

function Item_List({ title, items }: { title: string; items: Item[] }) {
  return (
    <div className="grid w-full gap-2">
      <p className="font-medium">{title}</p>
      <ul className="flex flex-wrap gap-2">
        {items.map(({ id, text }) => (
          <li
            key={id}
            className="rounded-full border-2 border-black bg-white px-3 py-1 font-semibold"
          >
            <bdi>{text}</bdi>
          </li>
        ))}
      </ul>
    </div>
  );
}

function to_item(area: string): Item {
  return { id: area, text: area };
}

function get_counts({ watch, likes, comments, searches, chats, saves, posts }: Story_Stats): Item[] {
  const counts: [Text_Key, number | null | undefined][] = [
    ["cards.no_story_count_videos", watch?.count],
    ["cards.no_story_count_likes", likes?.count],
    ["cards.no_story_count_comments", comments?.count],
    ["cards.no_story_count_searches", searches?.count],
    ["cards.no_story_count_messages", chats?.messages],
    ["cards.no_story_count_saves", saves],
    ["cards.no_story_count_posts", posts],
  ];
  return counts.flatMap(([key, count]) => (count ? [{ id: key, text: t(key, { count }) }] : []));
}

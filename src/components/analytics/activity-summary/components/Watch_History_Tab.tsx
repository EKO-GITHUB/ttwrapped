import { CalendarDays, History } from "lucide-react";
import { useMemo } from "react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import DeferredRender from "@/components/custom/DeferredRender";
import type { Your_Activity } from "@/types/TikTok_Data_Schema";
import { type Watch_History_Row, watch_history_columns } from "./table-columns";

export default function Watch_History_Tab({
  watch_history,
  liked_links,
  favorited_links,
}: {
  watch_history: Your_Activity["Watch History"]["VideoList"];
  liked_links: Set<string>;
  favorited_links: Set<string>;
}) {
  const enhanced_watch_history = useMemo(
    () =>
      watch_history.map(
        (item): Watch_History_Row => ({
          ...item,
          is_liked: liked_links.has(item.Link),
          is_favorited: favorited_links.has(item.Link),
        }),
      ),
    [watch_history, liked_links, favorited_links],
  );

  return (
    <DeferredRender>
      <Section_Body className="motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in">
        <Subsection
          icon={CalendarDays}
          title="Daily activity"
        >
          <Activity_Map
            data={watch_history}
            date_field="Date"
            title="Videos watched per day"
            singular_label="video watched"
            plural_label="videos watched"
          />
        </Subsection>

        <Activity_Table
          rows={enhanced_watch_history}
          columns={watch_history_columns}
          title="Watch history"
          icon={History}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />
      </Section_Body>
    </DeferredRender>
  );
}

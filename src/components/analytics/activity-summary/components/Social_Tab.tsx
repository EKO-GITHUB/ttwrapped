import { UserCheck, Users } from "lucide-react";
import Activity_Table from "@/components/analytics/shared/Activity_Table";
import Stat_Grid, { Stat_Tile } from "@/components/analytics/shared/Stat_Grid";
import { Section_Body } from "@/components/analytics/shared/Subsection_Heading";
import { Your_Activity } from "@/types/TikTok_Data_Schema";
import { social_columns } from "./table-columns";

export default function Social_Tab({ activity }: { activity: Your_Activity }) {
  const followers = activity.Follower.FansList;
  const following = activity.Following.Following;

  return (
    <Section_Body className="motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in">
      <Stat_Grid className="sm:grid-cols-2">
        <Stat_Tile
          size="lg"
          icon={Users}
          label="Followers in your export"
          value={followers.length}
        />
        <Stat_Tile
          size="lg"
          icon={UserCheck}
          label="Following in your export"
          value={following.length}
        />
      </Stat_Grid>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
        <Activity_Table
          rows={followers}
          columns={social_columns}
          title="Followers"
          icon={Users}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />
        <Activity_Table
          rows={following}
          columns={social_columns}
          title="Following"
          icon={UserCheck}
          searchable={true}
          initial_sort={{ id: "date", direction: "desc" }}
        />
      </div>
    </Section_Body>
  );
}

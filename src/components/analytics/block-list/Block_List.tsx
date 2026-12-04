"use client";

import { CalendarDays, UserX } from "lucide-react";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { pluralize } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";
import Analytics_Section from "./components/Analytics_Section";
import Block_List_Table from "./components/Block_List_Table";
import Empty_Block_List from "./components/Empty_Block_List";

export default function Block_List() {
  const app_settings_is_valid = useData_store((state) => state.app_settings_is_valid);
  const app_settings = useData_store((state) => state.app_settings)!;

  if (!app_settings_is_valid) {
    return <Empty_Block_List />;
  }

  const blocked_users = app_settings["Block List"].BlockList.sort(
    (a, b) => new Date(b.Date).getTime() - new Date(a.Date).getTime(),
  );

  if (blocked_users.length === 0) return <No_Blocked_Users />;

  return (
    <Data_Section_Card
      value="block-list"
      title="Block List"
      description="Users you've blocked and blocking activity patterns"
      icon={<UserX className="h-6 w-6" />}
      badge={pluralize(blocked_users.length, "blocked account", "blocked accounts")}
    >
      <Section_Body>
        <Analytics_Section blocked_users={blocked_users} />

        <Subsection
          icon={CalendarDays}
          title="Blocks per day"
        >
          <Activity_Map
            data={blocked_users}
            date_field="Date"
            title="Blocks per day"
            singular_label="block"
            plural_label="blocks"
          />
        </Subsection>

        <Block_List_Table blocked_users={blocked_users} />
      </Section_Body>
    </Data_Section_Card>
  );
}

function No_Blocked_Users() {
  return (
    <Data_Section_Card
      value="block-list"
      title="Block List"
      description="Users you've blocked and blocking activity patterns"
      icon={<UserX className="h-6 w-6" />}
    >
      <Empty_State
        variant="no_items"
        icon={UserX}
        title="No blocked users"
        description="You haven't blocked any users, or they were not included in your TikTok data export."
      />
    </Data_Section_Card>
  );
}

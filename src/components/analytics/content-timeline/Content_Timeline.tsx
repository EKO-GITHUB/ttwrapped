"use client";

import { CalendarDays, FileVideo } from "lucide-react";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Analytics_Section from "./components/Analytics_Section";
import Deleted_Posts_Section from "./components/Deleted_Posts_Section";
import Empty_Content_Timeline from "./components/Empty_Content_Timeline";
import Posts_Table from "./components/Posts_Table";

export default function Content_Timeline() {
  const post_is_valid = useData_store((state) => state.post_is_valid);
  const post = useData_store((state) => state.post)!;

  if (!post_is_valid) {
    return <Empty_Content_Timeline />;
  }

  const posts = post.Posts.VideoList;

  const deleted_posts = post["Recently Deleted Posts"].PostList;

  if (posts.length === 0) return <No_Posts />;

  return (
    <Data_Section_Card
      value="content-timeline"
      title={t("activity.posts_title")}
      description={t("activity.posts_description")}
      icon={<FileVideo className="h-6 w-6" />}
      badge={t("activity.posts_count", { count: posts.length })}
    >
      <Section_Body>
        <Analytics_Section posts={posts} />

        <Subsection
          icon={CalendarDays}
          title={t("activity.posts_per_day")}
        >
          <Activity_Map
            data={posts}
            date_field="Date"
            title={t("activity.posts_per_day")}
            describe_count={(count) => t("activity.posts_count", { count })}
          />
        </Subsection>

        <Posts_Table posts={posts} />

        {deleted_posts && deleted_posts.length > 0 && <Deleted_Posts_Section deleted_posts={deleted_posts} />}
      </Section_Body>
    </Data_Section_Card>
  );
}

function No_Posts() {
  return (
    <Data_Section_Card
      value="content-timeline"
      title={t("activity.posts_title")}
      description={t("activity.posts_description")}
      icon={<FileVideo className="h-6 w-6" />}
    >
      <Empty_State
        variant="no_items"
        icon={FileVideo}
        title={t("activity.posts_empty_title")}
        description={t("activity.posts_empty_text")}
      />
    </Data_Section_Card>
  );
}

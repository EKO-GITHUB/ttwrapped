"use client";

import { CalendarDays, MessageSquare } from "lucide-react";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Analytics_Section from "./components/Analytics_Section";
import Comments_Table from "./components/Comments_Table";
import Empty_Comment_History from "./components/Empty_Comment_History";

export default function Comment_History() {
  const comment_is_valid = useData_store((state) => state.comment_is_valid);
  const comment = useData_store((state) => state.comment)!;

  if (!comment_is_valid) {
    return <Empty_Comment_History />;
  }

  const comments = comment.Comments.CommentsList;

  if (comments.length === 0) return <No_Comments />;

  return (
    <Data_Section_Card
      value="comment-history"
      title={t("activity.comments_title")}
      description={t("activity.comments_description")}
      icon={<MessageSquare className="h-6 w-6" />}
      badge={t("activity.comments_count", { count: comments.length })}
    >
      <Section_Body>
        <Comments_Table comments={comments} />
        <Analytics_Section comments={comments} />

        <Subsection
          icon={CalendarDays}
          title={t("activity.comments_per_day")}
        >
          <Activity_Map
            data={comments}
            date_field="date"
            title={t("activity.comments_per_day")}
            describe_count={(count) => t("activity.comments_count", { count })}
          />
        </Subsection>
      </Section_Body>
    </Data_Section_Card>
  );
}

function No_Comments() {
  return (
    <Data_Section_Card
      value="comment-history"
      title={t("activity.comments_title")}
      description={t("activity.comments_description")}
      icon={<MessageSquare className="h-6 w-6" />}
    >
      <Empty_State
        variant="no_items"
        icon={MessageSquare}
        title={t("activity.comments_empty_title")}
        description={t("activity.comments_empty_text")}
      />
    </Data_Section_Card>
  );
}

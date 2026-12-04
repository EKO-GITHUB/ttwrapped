"use client";

import { CalendarDays, MessageSquare } from "lucide-react";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { pluralize } from "@/lib/format";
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

  const comments = comment.Comments.CommentsList.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  if (comments.length === 0) return <No_Comments />;

  return (
    <Data_Section_Card
      value="comment-history"
      title="Comment History"
      description="Your comments on TikTok videos and engagement patterns"
      icon={<MessageSquare className="h-6 w-6" />}
      badge={pluralize(comments.length, "comment", "comments")}
    >
      <Section_Body>
        <Analytics_Section comments={comments} />

        <Subsection
          icon={CalendarDays}
          title="Comments per day"
        >
          <Activity_Map
            data={comments}
            date_field="date"
            title="Comments per day"
            singular_label="comment"
            plural_label="comments"
          />
        </Subsection>

        <Comments_Table comments={comments} />
      </Section_Body>
    </Data_Section_Card>
  );
}

function No_Comments() {
  return (
    <Data_Section_Card
      value="comment-history"
      title="Comment History"
      description="Your comments on TikTok videos and engagement patterns"
      icon={<MessageSquare className="h-6 w-6" />}
    >
      <Empty_State
        variant="no_items"
        icon={MessageSquare}
        title="No comments found"
        description="You haven't posted any comments yet, or they were not included in your TikTok data export."
      />
    </Data_Section_Card>
  );
}

"use client";

import type { ComponentType } from "react";
import { useShallow } from "zustand/react/shallow";
import Dashboard_Summary from "@/components/analytics/Dashboard_Summary";
import When_You_Watched from "@/components/analytics/When_You_Watched";
import Ad_Tracking_Sections from "@/components/analytics/ad-tracking/Ad_Tracking_Sections";
import Block_List from "@/components/analytics/block-list/Block_List";
import Comment_History from "@/components/analytics/comment-history/Comment_History";
import Content_Timeline from "@/components/analytics/content-timeline/Content_Timeline";
import Direct_Message from "@/components/analytics/direct-message/Direct_Message";
import Find_Box from "@/components/analytics/find/Find_Box";
import Followers from "@/components/analytics/followers/Followers";
import Hashtag_List from "@/components/analytics/hashtag-list/Hashtag_List";
import Likes_And_Shares from "@/components/analytics/likes-and-shares/Likes_And_Shares";
import Login_History from "@/components/analytics/login-history/Login_History";
import Privacy_Settings_Panel from "@/components/analytics/privacy-settings-panel/Privacy_Settings_Panel";
import Profile_Overview from "@/components/analytics/profile-overview/Profile_Overview";
import Searches from "@/components/analytics/searches/Searches";
import { Dashboard_View_Provider, useDashboard_View } from "@/components/analytics/shared/Dashboard_View";
import Shopping from "@/components/analytics/shopping/Shopping";
import TikTok_Live from "@/components/analytics/tiktok-live/TikTok_Live";
import Watch_History from "@/components/analytics/watch-history/Watch_History";
import Schema_Drift_Notice from "@/components/custom/Schema_Drift_Notice";
import { Accordion } from "@/components/ui/accordion";
import { section_configs } from "@/stores/constants";
import { Subsection_Ref, is_not_exported } from "@/stores/schema_drift";
import type { App_State } from "@/stores/types";
import { useData_store } from "@/stores/useData_store";

export default function Analytics_Dashboard() {
  return (
    <Dashboard_View_Provider>
      <Schema_Drift_Notice />
      <Find_Box />
      <Dashboard_Summary />
      <When_You_Watched />
      <Sections />
    </Dashboard_View_Provider>
  );
}

type Section = { name: string; Section: ComponentType; reads: readonly Subsection_Ref[] };

const read_activity = (
  ...subsections: Extract<Subsection_Ref, { section: "Your Activity" }>["subsection"][]
): Subsection_Ref[] => subsections.map((subsection) => ({ section: "Your Activity", subsection }));

/** What somebody did on TikTok comes first, then what TikTok knows about the account. */
const SECTIONS: Section[] = [
  { name: "Watch history", Section: Watch_History, reads: read_activity("Watch History") },
  { name: "Searches", Section: Searches, reads: read_activity("Searches") },
  { name: "Comments", Section: Comment_History, reads: [{ section: "Comment", subsection: "Comments" }] },
  {
    name: "Direct messages",
    Section: Direct_Message,
    reads: [{ section: "Direct Message", subsection: "Direct Messages" }],
  },
  {
    name: "Likes, favorites and shares",
    Section: Likes_And_Shares,
    reads: read_activity(
      "Like List",
      "Favorite Videos",
      "Share History",
      "Reposts",
      "Favorite Effects",
      "Favorite Collection",
    ),
  },
  { name: "Followers and following", Section: Followers, reads: read_activity("Follower", "Following") },
  {
    name: "Posts",
    Section: Content_Timeline,
    reads: [
      { section: "Post", subsection: "Posts" },
      { section: "Post", subsection: "Recently Deleted Posts" },
    ],
  },
  {
    name: "TikTok LIVE",
    Section: TikTok_Live,
    reads: [
      { section: "Tiktok Live", subsection: "Watch Live History" },
      { section: "Tiktok Live", subsection: "Watch Live Settings" },
      { section: "Tiktok Live", subsection: "Go Live Settings" },
    ],
  },
  {
    name: "TikTok Shop",
    Section: Shopping,
    reads: [
      { section: "TikTok Shop", subsection: "Product Browsing History" },
      { section: "TikTok Shop", subsection: "Shopping Cart List" },
    ],
  },
  { name: "Hashtags", Section: Hashtag_List, reads: read_activity("Hashtag", "Favorite Hashtags") },
  { name: "Profile", Section: Profile_Overview, reads: [{ section: "Profile", subsection: "Profile Info" }] },
  { name: "Logins", Section: Login_History, reads: read_activity("Login History") },
  {
    name: "Privacy settings",
    Section: Privacy_Settings_Panel,
    reads: [{ section: "App Settings", subsection: "Settings" }],
  },
  {
    name: "Ads and tracking",
    Section: Ad_Tracking_Sections,
    reads: [
      { section: "Ads and data", subsection: "Off TikTok Activity" },
      { section: "Ads and data", subsection: "Ad Interests" },
    ],
  },
  { name: "Blocked accounts", Section: Block_List, reads: [{ section: "App Settings", subsection: "Block List" }] },
];

function Sections() {
  const { open_sections, set_open_sections } = useDashboard_View();
  const absent = useData_store(useShallow((state) => SECTIONS.filter((section) => is_absent(section, state))));

  return (
    <>
      <Accordion
        type="multiple"
        value={open_sections}
        onValueChange={set_open_sections}
        className="space-y-3"
      >
        {SECTIONS.map((section) => !absent.includes(section) && <section.Section key={section.name} />)}
      </Accordion>
      {absent.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Your file has nothing on: {absent.map(({ name }) => name).join(", ")}.
        </p>
      )}
    </>
  );
}

/** A section that couldn't be read is null, and is shown with the reason. */
function is_absent({ reads }: Section, state: App_State) {
  return reads.every((ref) => {
    if (is_not_exported(state.schema_issues, ref)) return true;
    const key = section_configs.find(({ data_key }) => data_key === ref.section)?.key;
    const data: Record<string, unknown> | null = key ? state[key] : null;
    return data !== null && data[ref.subsection] === undefined;
  });
}

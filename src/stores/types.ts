import type { Habit_Share, Habit_Steps } from "@/lib/habit_counts/scales";
import type { Share_Outcome } from "@/lib/habit_counts/share_habits";
import type { Report_Request } from "@/lib/schema_report/report_wire_schema";
import type { Report_Outcome } from "@/lib/schema_report/send_report";
import type { Load_Error } from "@/stores/load_error";
import { Schema_Issue } from "@/stores/schema_drift";
import { Slide_Id } from "@/stores/slide_sources";
import { Card_Fact_Id, Card_Kind } from "@/stores/story/card_facts";
import { Character_Id } from "@/stores/story/characters";
import type { Friend_Numbers } from "@/stores/story/friend_numbers";
import { Story_Stats, Time_Guess } from "@/stores/story/story_types";
import {
  Ads_And_Data,
  App_Settings,
  Comment,
  Direct_Message,
  Post,
  Profile,
  TikTok_Shop,
  Tiktok_Live,
  Your_Activity,
} from "@/types/App_Data_Schema";

export type View_State = "upload" | "slideshow" | "complete" | "dashboard";

export type Schema_Report_Status = "idle" | "sending" | "sent" | "failed";

export type Upload_Phase = "reading" | "parsing" | "checking";

/** The file format chosen when the export was requested from TikTok. */
export type Export_Format = "json" | "txt";

/** "mixed" for JSON and TXT files that were joined. */
export type Loaded_Format = Export_Format | "mixed";

/**
 * The time between two watch histories that no file covers, from the last video of the older one to the first of the newer
 * one. These aren't days without TikTok.
 */
export type Watch_Gap = { last_before: number; first_after: number };

/** `path` has the folders of a file that was dropped with its folder. */
export type Chosen_File = { file: File; path: string };

export type Data_Section_Key =
  | "ads_and_data"
  | "app_settings"
  | "comment"
  | "direct_message"
  | "post"
  | "profile"
  | "tiktok_shop"
  | "tiktok_live"
  | "your_activity";

export type App_State = {
  story_stats: Story_Stats | null;
  slide_ids: Slide_Id[];
  /** The answer to the story's question, "shown" when the person skipped it. */
  time_guess: Time_Guess;
  /** The slides whose comments, searches or top chat the person chose to see. */
  uncovered_slides: Slide_Id[];
  /** Somebody who keeps one thing covered isn't asked about the next. */
  keeps_covered: boolean;
  /** null means the first one that fits, which the story reveals. */
  picked_character: Character_Id | null;
  /** The person's own username on their cards. */
  shows_name: boolean;
  /** null means the defaults, until a switch is touched. */
  card_facts: Record<Card_Kind, Card_Fact_Id[] | null>;
  was_story_closed: boolean;
  /** From a friend's link. It stays when another file is opened. */
  friend: Friend_Numbers | null;
  is_friend_link_damaged: boolean;
  ads_and_data: Ads_And_Data | null;
  ads_and_data_is_valid: boolean;
  app_settings: App_Settings | null;
  app_settings_is_valid: boolean;
  comment: Comment | null;
  comment_is_valid: boolean;
  direct_message: Direct_Message | null;
  direct_message_is_valid: boolean;
  post: Post | null;
  post_is_valid: boolean;
  profile: Profile | null;
  profile_is_valid: boolean;
  tiktok_shop: TikTok_Shop | null;
  tiktok_shop_is_valid: boolean;
  tiktok_live: Tiktok_Live | null;
  tiktok_live_is_valid: boolean;
  your_activity: Your_Activity | null;
  your_activity_is_valid: boolean;
  schema_issues: Schema_Issue[];
  export_format: Loaded_Format;
  /** TikTok translated the TXT files, and only those that can be told by what is in them were read. */
  has_unknown_files: boolean;
  /** Newest first. Only exports joined from several files have any. */
  watch_gaps: Watch_Gap[];
  schema_report_status: Schema_Report_Status;
  schema_report_result: Report_Outcome | null;
  /** What the finish view offers to share. */
  habit_steps: Habit_Steps | null;
  habit_share_outcome: Share_Outcome | "sending" | null;
  error: Load_Error | null;
  view_state: View_State;
  is_loading: boolean;
  upload_phase: Upload_Phase | null;
  is_demo_mode: boolean;
};

export type Validated_Sections = Pick<App_State, Data_Section_Key | `${Data_Section_Key}_is_valid` | "schema_issues">;

export type App_Actions = {
  /** Several files are read as exports of one account. */
  handle_file_load: (files: Chosen_File[] | Promise<Chosen_File[]>) => Promise<void>;
  load_demo_data: () => Promise<void>;
  go_to_slideshow: () => void;
  finish_story: () => void;
  close_story: () => void;
  go_to_dashboard: () => void;
  /** The cards, or why there is no story. */
  go_to_results: () => void;
  /** The home page with the loaded export kept, so that the results can be opened again. */
  go_home: () => void;
  /** A view from the browser's history. */
  show_view: (view: View_State) => void;
  reset: () => void;
  /** null for a damaged link. */
  set_friend: (friend: Friend_Numbers | null) => void;
  set_time_guess: (guess: Time_Guess) => void;
  set_uncovered: (id: Slide_Id, is_uncovered: boolean) => void;
  pick_character: (id: Character_Id) => void;
  set_shows_name: (shows_name: boolean) => void;
  set_card_facts: (kind: Card_Kind, facts: Card_Fact_Id[]) => void;
  send_schema_report: (report: Report_Request) => Promise<void>;
  share_habits: (share: Habit_Share) => Promise<void>;
};

export type UseData_store = App_State & App_Actions;

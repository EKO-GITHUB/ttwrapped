"use client";

import { Slide_Context, Slide_Entrance, Slide_Title, slide_type } from "@/components/slideshow/Slide_Text";
import { cn } from "@/lib/utils";
import { useData_store } from "@/stores/useData_store";

const one_year_ago = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
const formatted_date = one_year_ago.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

/**
 * The opening card: a dark panel that is the slide's content box, centered on the dotted background with the same side
 * margins as every other slide's text and starting below the progress bar and controls.
 */
export function Slide_Welcome() {
  const profile = useData_store((state) => state.profile);

  const profile_photo = profile?.["Profile Info"].ProfileMap.profilePhoto;
  const username = profile?.["Profile Info"].ProfileMap.userName;

  return (
    <div className="flex w-full max-w-md flex-1 flex-col items-center justify-center rounded-xl bg-slate-800 px-6 py-8">
      <Slide_Title>
        Your <br />
        TikTok Wrapped
      </Slide_Title>
      {profile_photo && (
        <Slide_Entrance
          as="div"
          from="scale"
          delay={0.3}
          className="mt-6"
        >
          <img
            src={profile_photo}
            alt={username || "Profile"}
            className="size-24 rounded-full border-4 border-white/50 object-cover"
          />
        </Slide_Entrance>
      )}
      {username && (
        <Slide_Entrance
          delay={0.45}
          className={cn("mt-3 max-w-full font-semibold wrap-anywhere", slide_type.body)}
        >
          @{username}
        </Slide_Entrance>
      )}
      <Slide_Context
        delay={0.6}
        className="mt-6"
      >
        From <strong className="font-bold">{formatted_date}</strong> to today!
      </Slide_Context>
    </div>
  );
}

import type { Txt_File } from "@/stores/parse_txt_export";

/**
 * Made-up TXT exports, with two entries in each list. File names, labels and layout follow what parsers of real exports
 * read: nadiadmello/SocialMediaAddiction, vptr-dev/keptwise and sadorlovsky/ttdl (English, 2026),
 * dayyanmirza/Dashboard-Content-Creation (posts, 2025), JoshuaShunk/tik-tok-wrapped and Lucent/merged-chat-timeline
 * (direct messages), d3i-infra/dd-education (Dutch, June 2026) and charliethomson/TiktokAnalysis (2021), all on GitHub.
 */

const DIRECT_MESSAGES = `>>> Chat History with friend_1::
2026-11-02 20:02:00 UTC me: see you there
2026-11-01 20:01:00 UTC friend_1: first line

Note: third line

>>> Chat History with friend_2::
2026-11-02 20:02:00 UTC friend_2: https://www.tiktokv.com/share/video/2/
2026-11-01 20:01:00 UTC me: at 10:30?
`;

const ENGLISH: Record<string, string> = {
  "TikTok/Your Activity/Watch History.txt": `Date: 2026-11-02 20:02:00 UTC
Link: https://www.tiktokv.com/share/video/2/

Date: 2026-11-01 20:01:00 UTC
Link: https://www.tiktokv.com/share/video/1/

`,
  "TikTok/Likes and Favorites/Like List.txt": `Date: 2026-11-02 20:02:00 UTC
Link: https://www.tiktokv.com/share/video/2/

Date: 2026-11-01 20:01:00 UTC
Link: https://www.tiktokv.com/share/video/1/
`,
  "TikTok/Likes and Favorites/Favorite Videos.txt": `Date: 2026-11-02 20:02:00 UTC
Link: https://www.tiktokv.com/share/video/2/

Date: 2026-11-01 20:01:00 UTC
Link: https://www.tiktokv.com/share/video/1/
`,
  "TikTok/Likes and Favorites/Favorite HashTags.txt": `Date: 2026-11-02 20:02:00 UTC
HashTag Link:: https://www.tiktok.com/tag/two

Date: 2026-11-01 20:01:00 UTC
HashTag Link:: https://www.tiktok.com/tag/one
`,
  "TikTok/Likes and Favorites/Favorite Effects.txt": `Date: 2026-11-02 20:02:00 UTC
Effect Link: https://www.tiktok.com/sticker/2

Date: 2026-11-01 20:01:00 UTC
Effect Link: https://www.tiktok.com/sticker/1
`,
  "TikTok/Likes and Favorites/Favorite Collections.txt": "You have no data in this section",
  "TikTok/Comments/Comments.txt": `Date: 2026-11-02 20:02:00 UTC
Comment: first line
Recipe: second line

last line
Photo: N/A
Url: https://www.tiktokv.com/share/video/2/

Date: 2026-11-01 20:01:00 UTC
Comment: :) nice
Photo: N/A
Url: https://www.tiktokv.com/share/video/1/
`,
  "TikTok/Your Activity/Share History.txt": `Date: 2026-11-02 20:02:00 UTC
Shared Content: video
Link: https://www.tiktokv.com/share/video/2/
Method: whatsapp

Date: 2026-11-01 20:01:00 UTC
Shared Content: video
Link: https://www.tiktokv.com/share/video/1/
Method: copy
`,
  "TikTok/Your Activity/Searches.txt": `Date: 2026-11-02 20:02:00 UTC
Search Term: pasta: how long

Date: 2026-11-01 20:01:00 UTC
Search Term: moss garden
`,
  "TikTok/Your Activity/Login History.txt": `Date: 2026-11-02 20:02:00 UTC
IP: 192.0.2.2
Device Model: Phone 2
Device System: OS 2
Network Type: Wi-Fi
Carrier: Example

Date: 2026-11-01 20:01:00 UTC
IP: 2001:db8::1
Device Model: Phone 1
Device System: OS 1
Network Type: Wi-Fi
Carrier: Example
`,
  "TikTok/Your Activity/Hashtag.txt": `Hashtag Name: two
Hashtag Link: https://www.tiktok.com/tag/two

Hashtag Name: one
Hashtag Link: https://www.tiktok.com/tag/one
`,
  "TikTok/Your Activity/Activity Summary.txt": `Videos watched to the end since account registration: 1200
Videos commented on since account registration: 34
Videos shared since account registration: 56
`,
  "TikTok/Your Activity/Reposts.txt": `Creation Time: 2026-11-01 20:01:00 UTC
Link: https://www.tiktokv.com/share/video/1/
`,
  "TikTok/Your Activity/Off TikTok Activity.txt": `Date: 2026-11-01 20:01:00 UTC
Source: example.com
Event: ViewContent
`,
  "TikTok/Your Activity/Ad Interests.txt": "Ad Interest Categories: Food & Drink|Travel\n",
  "TikTok/Direct Messages/Direct Messages.txt": DIRECT_MESSAGES,
  "TikTok/Posts/Posts.txt": `Date: 2026-11-02 20:02:00 UTC
Link: https://example.com/photo-1.jpg
https://example.com/photo-2.jpg
Like(s): 10
Who can view: Public
Allow comments: Yes
Allow stitches: No
Allow duets: No
Allow stickers: No
Allow sharing to story: Yes
Content disclosure: No
AI-generated content: No
Sound: original sound
Location: N/A
Title: a title
Adds yours text: N/A

Date: 2026-11-01 20:01:00 UTC
Link: https://example.com/video.mp4
Like(s): 20
Who can view: Friends
Allow comments: Yes
Sound: original sound
Title: over
two lines
`,
  "TikTok/Posts/Recently Deleted Posts.txt": "You have no data in this section\n",
  "TikTok/Profile and Settings/Follower.txt": `Date: 2026-11-02 20:02:00 UTC
Username: fan_2

Date: 2026-11-01 20:01:00 UTC
Username: fan_1
`,
  "TikTok/Profile and Settings/Following.txt": `Date: 2026-11-02 20:02:00 UTC
Username: creator_2

Date: 2026-11-01 20:01:00 UTC
Username: creator_1
`,
  "TikTok/Profile and Settings/Block List.txt": `Date: 2026-11-02 20:02:00 UTC
Username: blocked_2

Date: 2026-11-01 20:01:00 UTC
Username: blocked_1
`,
  "TikTok/Profile and Settings/Profile Information.txt": `Profile Photo: https://example.com/me.jpg
Username: me
Nickname: Me Myself
Telephone Number: N/A
Email Address: me@example.com
Account Region: NL
Bio Description: first line
second line
Birthdate: 01-Jan-2000
Follower Count: 2
Following Count: 2
Like(s) Received: 30
`,
  "TikTok/Profile and Settings/Settings.txt": `Private Account: Disabled
Personalized Ads: Enabled
Suggest your account to people who open or send links to you: Enabled
Who Can Post Comments: Friends
Allow Download: Everyone
App Language: en

Push Notification
New Fans: On
Desktop notification: Off

Content Preferences:
Video Languages Preferences: []
Interests: Food
Keyword filters for videos in For You feed: [spoilers, spiders]
Keyword filters for videos in Following feed: []
`,
};

const DUTCH: Record<string, string> = {
  "TikTok/Je activiteit/Kijkgeschiedenis.txt": `Datum: 2026-06-02 20:02:00 UTC
Link: https://www.tiktokv.com/share/video/2/

Datum: 2026-06-01 20:01:00 UTC
Link: https://www.tiktokv.com/share/video/1/
`,
  "TikTok/Likes en favorieten/Likelijst.txt": `Datum: 2026-06-02 20:02:00 UTC
Link: https://www.tiktokv.com/share/video/2/

Datum: 2026-06-01 20:01:00 UTC
Link: https://www.tiktokv.com/share/video/1/
`,
  "TikTok/Likes en favorieten/Favoriete video's.txt": `Datum: 2026-06-02 20:02:00 UTC
Link: https://www.tiktokv.com/share/video/2/

Datum: 2026-06-01 20:01:00 UTC
Link: https://www.tiktokv.com/share/video/1/
`,
  "TikTok/Likes en favorieten/Favoriete geluiden.txt": "Er staan geen gegevens in dit gedeelte",
  "TikTok/Reacties/Reacties.txt": `Datum: 2026-06-02 20:02:00 UTC
Reactie: leuk
Foto: n.v.t.
Url: n.v.t.

Datum: 2026-06-01 20:01:00 UTC
Reactie: mooi
Foto: n.v.t.
Url: n.v.t.
`,
  "TikTok/Je activiteit/Geschiedenis delen.txt": `Datum: 2026-06-02 20:02:00 UTC
Gedeelde inhoud: video
Link: https://www.tiktokv.com/share/video/2/
Methode: whatsapp

Datum: 2026-06-01 20:01:00 UTC
Gedeelde inhoud: video
Link: https://www.tiktokv.com/share/video/1/
Methode: copy
`,
  "TikTok/Je activiteit/Zoekopdrachten.txt": `Datum: 2026-06-02 20:02:00 UTC
Zoekterm: pasta

Datum: 2026-06-01 20:01:00 UTC
Zoekterm: mos
`,
  "TikTok/Je activiteit/Inloggeschiedenis.txt": `Datum: 2026-06-02 20:02:00 UTC
IP: 192.0.2.2

Datum: 2026-06-01 20:01:00 UTC
IP: 192.0.2.1
`,
  "TikTok/Je activiteit/Samenvatting van activiteit.txt": `Video's tot het einde bekeken sinds accountregistratie: 1200
Video's waarop is gereageerd sinds accountregistratie: 34
Video's gedeeld sinds accountregistratie: 56
`,
  "TikTok/Directe berichten/Directe berichten.txt": DIRECT_MESSAGES,
  "TikTok/Profiel en instellingen/Volger.txt": `Datum: 2026-06-02 20:02:00 UTC
Gebruikersnaam: fan_2

Datum: 2026-06-01 20:01:00 UTC
Gebruikersnaam: fan_1
`,
  "TikTok/Profiel en instellingen/Volgend.txt": `Datum: 2026-06-02 20:02:00 UTC
Gebruikersnaam: creator_2

Datum: 2026-06-01 20:01:00 UTC
Gebruikersnaam: creator_1
`,
  "TikTok/Profiel en instellingen/Blokkeringslijst.txt": `Datum: 2026-06-02 20:02:00 UTC
Gebruikersnaam: blocked_2

Datum: 2026-06-01 20:01:00 UTC
Gebruikersnaam: blocked_1
`,
  "TikTok/Profiel en instellingen/Profielinformatie.txt": "Gebruikersnaam: me\n",
};

const FROM_2021: Record<string, string> = {
  "Activity/Video Browsing.txt": `Date: 2021-12-28 20:02:00
Video Link: https://www.tiktokv.com/share/video/2/

Date: 2021-12-27 20:01:00
Video Link: https://www.tiktokv.com/share/video/1/
`,
  "Activity/Likes.txt": `Date: 2021-12-28 20:02:00
Video Link: https://www.tiktokv.com/share/video/2/

Date: 2021-12-27 20:01:00
Video Link: https://www.tiktokv.com/share/video/1/
`,
  "Activity/Favorite Videos.txt": `Date: 2021-12-28 20:02:00
Link: https://www.tiktokv.com/share/video/2/
`,
  "Activity/Sharing.txt": `Date: 2021-12-28 20:02:00
Shared Content: video
Method: copy

Date: 2021-12-27 20:01:00
Shared Content: video
Method: copy
`,
  "Activity/Searches.txt": ENGLISH["TikTok/Your Activity/Searches.txt"]!,
  "Activity/Login History.txt": ENGLISH["TikTok/Your Activity/Login History.txt"]!,
  "Activity/Follower.txt": ENGLISH["TikTok/Profile and Settings/Follower.txt"]!,
  "Activity/Following.txt": ENGLISH["TikTok/Profile and Settings/Following.txt"]!,
  "App Settings/Block List.txt": ENGLISH["TikTok/Profile and Settings/Block List.txt"]!,
  "Comments/Comments.txt": `Date: 2021-12-28 20:02:00
Comment: nice

Date: 2021-12-27 20:01:00
Comment: wow
`,
  "Direct Messages/Direct Messages.txt": DIRECT_MESSAGES.replaceAll(" UTC", ""),
  "Profile/Profile Info.txt": "Username: me\n",
  "Videos/Videos.txt": `Date: 2021-12-28 20:02:00
Video Link: https://example.com/2.mp4
Like(s): 10

Date: 2021-12-27 20:01:00
Video Link: https://example.com/1.mp4
Like(s): 20
`,
};

export const TXT_EXPORTS = {
  "2021-12 TXT": to_files(FROM_2021),
  "2026-06 TXT in Dutch": to_files(DUTCH),
  "2026-11 TXT": to_files(ENGLISH),
  "2026-11 TXT in British English": to_files(ENGLISH).map(({ path, text }) => ({
    path: path.replaceAll("Favorite", "Favourite"),
    text,
  })),
} satisfies Record<string, Txt_File[]>;

function to_files(texts: Record<string, string>): Txt_File[] {
  return Object.entries(texts).map(([path, text]) => ({ path, text }));
}

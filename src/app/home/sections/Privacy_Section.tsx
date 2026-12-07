import { Check, Lock } from "lucide-react";
import React from "react";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { MIN_PEOPLE } from "@/lib/habit_counts/scales";
import { WORD_LIST_URL } from "@/lib/schema_report/report_constants";
import Info_Topic from "./Info_Topic";

export default function Privacy_Section() {
  return (
    <Data_Section_Card
      value="privacy"
      id="privacy"
      icon={<Lock className="h-6 w-6" />}
      title="Your Privacy First"
      description="Your TikTok export stays on your device."
    >
      <div className="space-y-6">
        <Info_Topic>
          <ul className="grid gap-2 text-foreground">
            <Summary_Item>All analytics processing happens entirely in your browser.</Summary_Item>
            <Summary_Item>
              Your watch history, comments, likes, and messages are never uploaded to any server.
            </Summary_Item>
            <Summary_Item>
              You can check it: wait a few seconds after the page has loaded, turn off your internet connection, then
              open your file. It works without one.
            </Summary_Item>
            <Summary_Item>
              Two things are yours to send or not: a format report when TTWrapped can&apos;t read part of your file, and
              rough ranges of how far you go with each habit. You see exactly what would be sent first, and nothing is
              sent unless you confirm.
            </Summary_Item>
          </ul>

          <p>
            The statistics, charts, and insights are generated locally in real-time, and once you close the page, they
            are gone. Images in your export, such as your profile photo and post covers, are loaded straight from
            TikTok&apos;s servers when they are shown. Pictures of your results are made in your browser. They go only
            to the app you pick when you tap Share, or to your downloads or clipboard. They never show search terms, the
            names of other people or what you wrote, apart from emoji you use a lot, and your own username only if you
            switch it on for a card. If you send a friend a link to compare, the scroll title and the few numbers listed
            there are in the link itself, after the “#”, which browsers don&apos;t send to any server. Apart from these
            images, any links you choose to open, and any pictures and links of your results you choose to share, the
            only information about your export that can leave your browser is what you review and choose to send: a
            format report or your habit ranges (see &quot;Optional format reports&quot; and &quot;Optional habit
            ranges&quot; below).
          </p>
        </Info_Topic>

        <Info_Topic title="No accounts, no sign-in">
          <p>
            TTWrapped has no user accounts and no sign-in. You simply upload the data export you downloaded from TikTok,
            and it is read directly in your browser. We never store your export on a server, and there is no profile of
            you for us to keep. When you go to TikTok&apos;s download page from here or set a reminder, your browser
            keeps the date for two weeks, so this page can ask whether your file is ready. The date never leaves your
            browser, and opening your file deletes it. Format reports you choose to send contain no values from your
            export, habit ranges are only counted, and neither is linked to you.
          </p>
        </Info_Topic>

        <Info_Topic title="Your TikTok data is never shared">
          <p>
            We do not collect, sell, or share the contents of your TikTok export, such as your watch history, likes,
            comments or messages. They never reach us or our host Vercel. If you choose to share your habit ranges, we
            receive those ranges, such as &quot;a heart for 1 in 8 to 12 videos&quot;, and nothing else from your
            export. The personal information in it stays private and is analyzed only on your device.
          </p>
        </Info_Topic>

        <Info_Topic title="Optional format reports">
          <p>
            TikTok sometimes changes the layout of its export. If part of yours can&apos;t be read or is new to
            TTWrapped, you can choose to send us a format report so we can update it. Nothing is sent unless you click
            &quot;Report to developer&quot;, review the exact report and click &quot;Send report&quot;. A report
            contains only TikTok section and field names, data types (such as text or number), whether TTWrapped could
            still show a part that changed, where a part TTWrapped knows turned up if TikTok moved it (naming only
            places TTWrapped knows) and whether it still has the expected format, and technical details about the report
            and TTWrapped itself (such as its schema version); our server adds the app version and the date. For fields
            or sections that are new to TTWrapped, it also says how many there are and which fields and data types are
            inside them. New names use only words from a{" "}
            <a
              href={WORD_LIST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              fixed list of general terms
              <span className="sr-only"> (opens in a new tab)</span>
            </a>{" "}
            in our open source code and from the names of fields TTWrapped already knows; any other word is replaced
            with &quot;?&quot; before the report is sent. So if TikTok used something personal, such as a username, as a
            field name, only those words could appear. A report never contains your messages, usernames, comments,
            dates, links, numbers, file name or any other content of your export, although it can show that your export
            contains a kind of data (for example, direct messages). Reports are published as public issues on our GitHub
            repository, where anyone can read them, and they stay there; public archives of GitHub activity may also
            copy them. Sending a report, like loading any page, means our host Vercel receives your IP address and
            browser type, which its request logs keep only briefly. Our code does not record them, and they are never
            sent to GitHub.
          </p>
        </Info_Topic>

        <Info_Topic title="Optional habit ranges">
          <p>
            At the end of the story, TTWrapped may ask whether you want to share how far you go with each habit, so that
            people can see how they compare. Nothing is sent unless you open the list, see every line of it and click
            &quot;Share&quot;. A line is a range or &quot;none&quot;, not your number: how many videos you give a heart,
            comment on, save or send to friends, how long a typical video stays on, how many videos friends send you,
            how often you search and post, and how many videos in your feed are new or old. Your username, dates, exact
            numbers, videos, search terms and everything you wrote stay in your browser. We add one to the month&apos;s
            count of people in each range and don&apos;t save your lines together, so the counts don&apos;t show who
            shared or which ranges belong to the same person. They are kept in a file at our host Vercel. Once at least{" "}
            {MIN_PEOPLE} people are counted on every line, we publish the totals with our open source code, and
            comparing you with them happens in your browser. Sharing, like loading any page, means that Vercel receives
            your IP address and browser type, which its request logs keep only briefly. Our code does not record them.
          </p>
        </Info_Topic>

        <Info_Topic title="Open source and transparent">
          <p>
            Our entire codebase is publicly available for anyone to inspect. You can verify exactly how your data is
            processed, check what leaves your browser and when, and see what an optional format report or shared range
            can contain and how our server handles it. Trust through transparency.
          </p>
        </Info_Topic>

        <Info_Topic title="Analytics disclaimer">
          <p>
            We use Vercel Web Analytics to collect anonymous usage statistics such as page views, visitor count, and
            geographic regions. This helps us understand how the service is being used. Vercel Analytics does not use
            cookies, does not collect personal information, and is designed to be privacy-friendly. No analytics data is
            ever connected to your TikTok data.
          </p>
        </Info_Topic>

        <Info_Topic title="Questions or GDPR requests?">
          <p>
            For any privacy questions or GDPR-related inquiries (data access, deletion, or portability requests), please
            contact us at{" "}
            <a
              href="mailto:contact@ttwrapped.com"
              className="underline"
            >
              contact@ttwrapped.com
            </a>
            . Format reports and habit ranges can&apos;t be linked to you, so we can&apos;t find or delete a particular
            person&apos;s.
          </p>
        </Info_Topic>

        <Info_Topic>
          <p className="text-sm italic">
            Your data is yours. We believe privacy should be the default, not a premium feature.
          </p>
        </Info_Topic>
      </div>
    </Data_Section_Card>
  );
}

function Summary_Item({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <Check
        aria-hidden
        className="mt-1.5 size-4 shrink-0 text-success"
      />
      <span>{children}</span>
    </li>
  );
}

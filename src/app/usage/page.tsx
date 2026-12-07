import { Info } from "lucide-react";
import Link from "next/link";
import Prose_Page, { type Prose_Section, prose_link } from "@/components/layout/Prose_Page";
import { page_metadata } from "@/lib/page_metadata";

export const metadata = page_metadata({
  title: "Usage Guidelines - TTWrapped",
  description:
    "How to use TTWrapped: supported export formats, sharing your results, understanding your data and troubleshooting.",
  path: "/usage",
});

const ISSUES_URL = "https://github.com/EKO-GITHUB/ttwrapped/issues";

const SECTIONS: Prose_Section[] = [
  {
    id: "supported-file-formats",
    title: "Supported File Formats",
    content: (
      <>
        <div
          role="note"
          className="flex gap-3 rounded-lg border border-border bg-muted/50 p-4 text-foreground"
        >
          <Info
            aria-hidden
            className="mt-1 size-5 shrink-0 text-primary"
          />
          <p>
            <strong>Choose JSON when you request your data, if you can.</strong> TikTok translates its TXT files into
            the language of your account, and TTWrapped can only read the English and Dutch ones. JSON works in every
            language.
          </p>
        </div>
        <p>TTWrapped accepts:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>ZIP files (.zip)</strong> - The archive you download from TikTok, with your data in JSON or TXT
            format. There is no need to unzip it
          </li>
          <li>
            <strong>JSON files (.json)</strong> - The file with all your data from inside that archive
          </li>
          <li>
            <strong>TXT files (.txt)</strong> - Files from a TXT archive, with their original names, such as &quot;Watch
            History.txt&quot;. Your Wrapped then only covers what is in them
          </li>
          <li>
            <strong>Several files or a folder</strong> - Choose several files at once, or drop a folder on the upload
            box. Two or more exports of the same account are joined: what is in both counts once. The story says so when
            months between them are missing
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable Use",
    content: (
      <>
        <p>When using TTWrapped, please:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Only analyze your own TikTok data or data you have explicit permission to access</li>
          <li>Use the insights for personal reflection and entertainment purposes</li>
          <li>Respect the privacy of others who may appear in your data (e.g., in direct messages)</li>
          <li>Do not use the service to harass, stalk, or harm others</li>
        </ul>
      </>
    ),
  },
  {
    id: "sharing-your-results",
    title: "Sharing Your Results",
    content: (
      <>
        <p>
          You are welcome to share your TTWrapped results on social media or with friends. Every slide has a Share
          button, and the end of the story has cards with or without your totals, on which you choose the facts.
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            These pictures never show search terms, the names of other people or what you wrote, apart from emoji you
            use a lot. A card has your own username only if you switch it on. Screenshots of the story or the dashboard
            can show all of it, so check them first
          </li>
          <li>Some pictures show when and how much you use TikTok, such as your busiest day</li>
          <li>Pictures are made in your browser and go only to the app you share them with</li>
          <li>
            To compare with a friend, send the link from the end of the story. It contains only the scroll title and
            numbers listed there, and anyone who has it can read them. Your friend opens the link, then their own file,
            and sees both side by side
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "understanding-your-data",
    title: "Understanding Your Data",
    content: (
      <>
        <p>
          The analysis provided by TTWrapped is based entirely on the data TikTok includes in your export. Please note:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            Watch times are estimates. The export says when each video came up, not how long you watched it, so
            TTWrapped uses the time until the next one
          </li>
          <li>
            TikTok often exports only the last months of your watch history. The story says which period yours covers.
            With an older export, choose both files together
          </li>
          <li>
            TikTok lists the videos that came up by number, without who made them or what they were about. Looking them
            up would mean telling someone what you watched, so TTWrapped doesn&apos;t
          </li>
          <li>Some data may be incomplete or missing depending on when you started using TikTok</li>
          <li>The data reflects your account activity and may not capture all interactions</li>
          <li>
            The scroll title and the animal at the end of the story are for fun. They come from numbers in your export
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "prohibited-activities",
    title: "Prohibited Activities",
    content: (
      <>
        <p>The following activities are not permitted:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Analyzing data that does not belong to you without permission</li>
          <li>Using the service for any illegal purposes</li>
          <li>Attempting to exploit, hack, or interfere with the service</li>
          <li>Using automated tools to abuse the service</li>
          <li>Misrepresenting TTWrapped or claiming false affiliation with TikTok</li>
        </ul>
      </>
    ),
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting",
    content: (
      <>
        <p>If you encounter issues:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>File not loading?</strong> Choose the ZIP exactly as you downloaded it from TikTok. If your data is
            in TXT format and not in English or Dutch, request it again in JSON format
          </li>
          <li>
            <strong>Connection lost?</strong> Keep the page open. A few seconds after it has loaded, TTWrapped works
            without a connection, unless your browser is set to save data
          </li>
          <li>
            <strong>Missing data?</strong> TikTok may not include all historical data in exports
          </li>
          <li>
            <strong>Error messages?</strong> Try refreshing the page and uploading again
          </li>
          <li>
            <strong>Some parts couldn&apos;t be read, or TikTok changed something?</strong> Use the &quot;Report to
            developer&quot; button in the notice. You&apos;ll see exactly what is sent first, and it contains only field
            names, data types and counts, never values from your export
          </li>
          <li>
            <strong>Other issues?</strong> Report them on our{" "}
            <a
              href={ISSUES_URL}
              className={prose_link}
            >
              GitHub repository
            </a>
            . Issues are public, so never paste any part of your export or screenshots of it
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "privacy-and-analytics",
    title: "Privacy and Analytics",
    content: (
      <p>
        Your TikTok data is analyzed entirely in your browser, and your export is never uploaded. However, we use Vercel
        Web Analytics to collect anonymous usage statistics (page views, visitor counts, geographic regions) to help
        improve the service. This analytics service is designed to be privacy-friendly and does not use cookies. If you
        choose to send a format report, only TikTok section and field names, data types and counts are sent, never
        values from your export, and the report is published as a public issue on GitHub. If you choose to share how far
        you go with each habit, only rough ranges are sent, and we only count how many people are in each. For full
        privacy details, see the{" "}
        <Link
          href="/#privacy"
          className={prose_link}
        >
          Privacy section on the homepage
        </Link>
        .
      </p>
    ),
  },
  {
    id: "questions",
    title: "Questions?",
    content: (
      <p>
        If you have questions about these guidelines or how to use TTWrapped, feel free to open an issue on our{" "}
        <a
          href={ISSUES_URL}
          className={prose_link}
        >
          GitHub repository
        </a>
        . We are happy to help! Please don&apos;t include any part of your export in an issue.
      </p>
    ),
  },
];

export default function Usage_Guidelines() {
  return (
    <Prose_Page
      title="Usage Guidelines"
      lead={
        <p className="text-lg">
          Welcome to TTWrapped! These guidelines will help you get the most out of your TikTok data analysis while using
          our service responsibly.
        </p>
      }
      sections={SECTIONS}
    />
  );
}

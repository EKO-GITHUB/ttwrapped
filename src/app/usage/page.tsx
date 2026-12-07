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
            <strong>Make sure to request your data in JSON format, not text.</strong> The text format is not supported.
          </p>
        </div>
        <p>TTWrapped accepts:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>JSON files (.json)</strong> - The direct data export file from TikTok
          </li>
          <li>
            <strong>ZIP files (.zip)</strong> - The compressed archive containing your JSON data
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
          You are welcome to share your TTWrapped results on social media or with friends. However, please be mindful
          of:
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Not sharing sensitive personal information visible in screenshots</li>
          <li>Being aware that your viewing habits and interests will be visible</li>
          <li>Respecting the privacy of any usernames or conversations that may appear</li>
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
          <li>Watch time estimates are calculated based on your watch history timestamps</li>
          <li>Some data may be incomplete or missing depending on when you started using TikTok</li>
          <li>The data reflects your account activity and may not capture all interactions</li>
          <li>Profile categorizations are for entertainment and self-reflection purposes</li>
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
            <strong>File not loading?</strong> Make sure you selected JSON format when requesting your data from TikTok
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
        values from your export, and the report is published as a public issue on GitHub. For full privacy details, see
        the{" "}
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

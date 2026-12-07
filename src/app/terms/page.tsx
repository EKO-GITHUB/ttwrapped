import Link from "next/link";
import Prose_Page, { type Prose_Section, prose_link } from "@/components/layout/Prose_Page";
import { MIN_PEOPLE } from "@/lib/habit_counts/scales";
import { page_metadata } from "@/lib/page_metadata";
import { WORD_LIST_URL } from "@/lib/schema_report/report_constants";

export const metadata = page_metadata({
  title: "Terms of Service - TTWrapped",
  description:
    "The terms for using TTWrapped, the free, open-source tool that analyzes your TikTok data export in your browser.",
  path: "/terms",
});

const REPOSITORY_URL = "https://github.com/EKO-GITHUB/ttwrapped";
const ISSUES_URL = "https://github.com/EKO-GITHUB/ttwrapped/issues";

const SECTIONS: Prose_Section[] = [
  {
    id: "section-1",
    title: "1. Acceptance of Terms",
    content: (
      <p>
        By accessing and using TTWrapped, you agree to be bound by these Terms of Service. If you do not agree to these
        terms, please do not use our service.
      </p>
    ),
  },
  {
    id: "section-2",
    title: "2. Description of Service",
    content: (
      <p>
        TTWrapped is a free, open-source web application that allows users to analyze their TikTok data exports locally
        in their browser. The service analyzes your data export entirely on your device and never uploads or stores it.{" "}
        <a
          href="#section-4"
          className={prose_link}
        >
          Section 4
        </a>{" "}
        describes how images referenced in your export are loaded and what you can choose to send: anonymous format
        reports and habit ranges.
      </p>
    ),
  },
  {
    id: "section-3",
    title: "3. User Responsibilities",
    content: (
      <>
        <p>You are responsible for:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>Obtaining your own TikTok data export through official TikTok channels</li>
          <li>Ensuring you have the right to access and analyze the data you upload</li>
          <li>Using the service in compliance with all applicable laws and regulations</li>
          <li>Not attempting to modify, or misuse the service</li>
        </ul>
      </>
    ),
  },
  {
    id: "section-4",
    title: "4. Privacy and Data",
    content: (
      <>
        <p>
          Your privacy is fundamental to our service. All analysis of your data export occurs locally in your browser,
          and your export is never uploaded. Apart from the images, format reports and habit ranges described below, we
          do not collect, store, or transmit any information from your data exports.
        </p>
        <p>
          <strong>Images:</strong> Images referenced in your export, such as your profile photo and post covers, are
          loaded straight from TikTok&apos;s servers when they are shown. Their web addresses are not sent to us or to
          our host Vercel.
        </p>
        <p>
          <strong>Pictures you share:</strong> Pictures of your results are made in your browser. When you share one, it
          goes to the app you choose, under that app&apos;s terms. We don&apos;t receive it.
        </p>
        <p>
          <strong>Links for friends:</strong> A link to compare with a friend contains the scroll title and the few
          numbers listed above the button. They are after the “#” in the link, a part browsers don&apos;t send to us.
          Anyone who has the link can read them.
        </p>
        <p>
          <strong>Format reports:</strong> If part of your export can&apos;t be read or is new to TTWrapped, you may
          choose to send a format report. Nothing is sent unless you review the report and confirm. It contains only
          TikTok section and field names, including those of new fields and sections and of the fields inside them, data
          types, whether TTWrapped could still show a part that changed, how many new fields or sections were found,
          where a part TTWrapped knows turned up if TikTok moved it (naming only places TTWrapped knows) and whether it
          still has the expected format, and technical details about the report and TTWrapped itself, never values from
          your export. New names use only words from a{" "}
          <a
            href={WORD_LIST_URL}
            className={prose_link}
          >
            fixed list of general terms
          </a>{" "}
          and from the names of fields TTWrapped already knows, and any other word is replaced with &quot;?&quot;. It is
          published publicly and permanently as an issue in our{" "}
          <a
            href={ISSUES_URL}
            className={prose_link}
          >
            GitHub repository
          </a>
          . Reports are anonymous, so we cannot identify or delete a particular person&apos;s report.
        </p>
        <p>
          <strong>Habit ranges:</strong> At the end of the story, you may choose to share how far you go with each
          habit, such as hearts, comments or searches. Nothing is sent unless you review every line and confirm. Each
          line is a rough range or &quot;none&quot; instead of an exact number, and contains no username, dates, videos
          or text. We only count how many people are in each range, by month, and don&apos;t save one person&apos;s
          ranges together. Once at least {MIN_PEOPLE} people are counted on every line, the totals are published with
          our source code. We cannot identify or remove a particular person&apos;s ranges.
        </p>
        <p>
          <strong>Web Analytics:</strong> We use Vercel Web Analytics to collect anonymous usage statistics including
          page views, visitor counts, and geographic regions. This analytics service does not use cookies, does not
          collect personally identifiable information, and is designed to be privacy-friendly. The analytics data
          collected is completely separate from your TikTok data and cannot be linked to any individual user or their
          uploaded files.
        </p>
        <p>
          For more details about privacy, please see our{" "}
          <Link
            href="/#privacy"
            className={prose_link}
          >
            Privacy section on the homepage
          </Link>
          . For GDPR-related inquiries (data access, deletion, or portability requests), contact us at{" "}
          <a
            href="mailto:contact@ttwrapped.com"
            className={prose_link}
          >
            contact@ttwrapped.com
          </a>
          . Anonymous format reports and habit ranges can&apos;t be linked to you, so we can&apos;t locate or delete a
          particular person&apos;s.
        </p>
      </>
    ),
  },
  {
    id: "section-5",
    title: "5. Intellectual Property",
    content: (
      <p>
        TTWrapped is open-source software. The source code is publicly available, and you are free to inspect, fork, and
        contribute to the project in accordance with the applicable open-source license. TikTok and related trademarks
        are the property of their respective owners.
      </p>
    ),
  },
  {
    id: "section-6",
    title: "6. Disclaimer of Warranties",
    content: (
      <p>
        TTWrapped is provided &quot;as is&quot; and &quot;as available&quot; without any warranties of any kind, either
        express or implied. We do not guarantee that the service will be uninterrupted, error-free, or free of harmful
        components. The accuracy of the analysis depends on the data provided by TikTok in your export.
      </p>
    ),
  },
  {
    id: "section-7",
    title: "7. Limitation of Liability",
    content: (
      <p>
        To the fullest extent permitted by law, TTWrapped and its creators shall not be liable for any indirect,
        incidental, special, consequential, or punitive damages arising from your use of the service.
      </p>
    ),
  },
  {
    id: "section-8",
    title: "8. Third-Party Services",
    content: (
      <p>
        TTWrapped is not affiliated with, endorsed by, or sponsored by TikTok or ByteDance. We are an independent
        project that helps users analyze their own data exports.
      </p>
    ),
  },
  {
    id: "section-9",
    title: "9. Changes to Terms",
    content: (
      <p>
        We reserve the right to modify these Terms of Service at any time. Changes will be effective immediately upon
        posting. Your continued use of the service after changes constitutes acceptance of the modified terms.
      </p>
    ),
  },
  {
    id: "section-10",
    title: "10. Contact",
    content: (
      <p>
        If you have any questions about these Terms of Service, please email us at{" "}
        <a
          href="mailto:contact@ttwrapped.com"
          className={prose_link}
        >
          contact@ttwrapped.com
        </a>
        . You can also reach out through our{" "}
        <a
          href={REPOSITORY_URL}
          className={prose_link}
        >
          GitHub repository
        </a>
        .
      </p>
    ),
  },
];

export default function Terms_Of_Service() {
  return (
    <Prose_Page
      title="Terms of Service"
      lead={<p className="text-sm text-muted-foreground">Last updated: December 2026</p>}
      sections={SECTIONS}
    />
  );
}

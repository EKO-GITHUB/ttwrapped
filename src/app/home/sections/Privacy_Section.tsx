import { Lock } from "lucide-react";
import Icon_Section from "./Icon_Section";

export default function Privacy_Section() {
  return (
    <Icon_Section
      value="privacy"
      icon={<Lock className="h-6 w-6" />}
      title="Your Privacy First"
      bg_color="bg-green-100 dark:bg-green-900/20"
      icon_color="text-green-600 dark:text-green-400"
    >
      <div className="space-y-4 text-gray-600 dark:text-gray-400">
        <p>
          <strong className="text-gray-800 dark:text-gray-200">Your TikTok export stays on your device.</strong> All
          analytics processing happens entirely in your browser. Your watch history, comments, likes, and messages are
          never uploaded to any server. The statistics, charts, and insights are generated locally in real-time, and
          once you close the page, they are gone. Images in your export, such as your profile photo and post covers, are
          loaded from TikTok&apos;s servers when they are shown. In the dashboard, your profile photo, AI-generated
          profile image and connected-account photos are loaded through our host Vercel&apos;s image service, which
          receives their web addresses, fetches the images and keeps resized copies in its cache for a limited time.
          Apart from these images and any links you choose to open, the only information about your export that can
          leave your browser is an optional format report that you review and choose to send (see &quot;Optional format
          reports&quot; below).
        </p>

        <p>
          <strong className="text-gray-800 dark:text-gray-200">No accounts, no sign-in.</strong> TTWrapped has no user
          accounts and no sign-in. You simply upload the data export you downloaded from TikTok, and it is read directly
          in your browser. Apart from the cached images described above, we never store your TikTok data on a server,
          and there is no profile of you for us to keep. Format reports you choose to send contain no values from your
          export and aren&apos;t linked to you.
        </p>

        <p>
          <strong className="text-gray-800 dark:text-gray-200">Your TikTok data is never shared.</strong> We do not
          collect, sell, or share the contents of your TikTok export (your watch history, likes, comments, messages or
          any other values) with third parties. The only values from your export that reach our host Vercel are the
          image addresses described above. The personal information in your data export stays private and is analyzed
          only on your device.
        </p>

        <p>
          <strong className="text-gray-800 dark:text-gray-200">Optional format reports.</strong> TikTok sometimes
          changes the layout of its export. If part of yours can&apos;t be read, you can choose to send us a format
          report so we can fix it. Nothing is sent unless you click &quot;Report to developer&quot;, review the exact
          report and click &quot;Send report&quot;. A report contains only TikTok section and field names that TTWrapped
          already knows, data types (such as text or number), how many new fields or sections were found, and technical
          details about the report and TTWrapped itself (such as its schema version); our server adds the app version
          and the date. It never contains your messages, usernames, comments, dates, links, numbers, file name or any
          other content of your export, although it can show that your export contains a kind of data (for example,
          direct messages). Reports are published as public issues on our GitHub repository, where anyone can read them,
          and they stay there; public archives of GitHub activity may also copy them. Sending a report, like loading any
          page, means our host Vercel receives your IP address and browser type, which its request logs keep only
          briefly. Our code does not record them, and they are never sent to GitHub.
        </p>

        <p>
          <strong className="text-gray-800 dark:text-gray-200">Open source and transparent.</strong> Our entire codebase
          is publicly available for anyone to inspect. You can verify exactly how your data is processed, check what
          leaves your browser and when, and see what an optional format report can contain and how our server checks it.
          Trust through transparency.
        </p>

        <p>
          <strong className="text-gray-800 dark:text-gray-200">Analytics disclaimer.</strong> We use Vercel Web
          Analytics to collect anonymous usage statistics such as page views, visitor count, and geographic regions.
          This helps us understand how the service is being used. Vercel Analytics does not use cookies, does not
          collect personal information, and is designed to be privacy-friendly. No analytics data is ever connected to
          your TikTok data.
        </p>

        <p>
          <strong className="text-gray-800 dark:text-gray-200">Questions or GDPR requests?</strong> For any privacy
          questions or GDPR-related inquiries (data access, deletion, or portability requests), please contact us at{" "}
          <a
            href="mailto:contact@ttwrapped.com"
            className="underline"
          >
            contact@ttwrapped.com
          </a>
          . Format reports can&apos;t be linked to you, so we can&apos;t find or delete a particular report.
        </p>

        <p className="text-sm italic">
          Your data is yours. We believe privacy should be the default, not a premium feature.
        </p>
      </div>
    </Icon_Section>
  );
}

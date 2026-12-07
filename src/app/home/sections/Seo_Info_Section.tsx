import Info_Topic from "./Info_Topic";

export function Seo_Info_Section() {
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="text-xl font-semibold text-foreground">About TTWrapped</h2>

      <div className="mt-4 space-y-6">
        <Info_Topic>
          <p>
            TTWrapped is a free, privacy-focused TikTok Wrapped analytics tool that transforms your TikTok data export
            into an illustrated story, similar to Spotify Wrapped. Every picture is drawn from your own numbers: how
            many videos came up, how old they were, how long you stayed, your hours, your busiest day, and the habits
            that give you your scroll title.
          </p>

          <p>
            Our TikTok data analyzer processes your complete data export including watch history, likes, comments,
            shares, direct messages, shopping activity, and login history. Upload the ZIP archive from TikTok, or a JSON
            or TXT file from it, to instantly generate comprehensive analytics dashboards with interactive charts,
            tables, and visualizations.
          </p>
        </Info_Topic>

        <Info_Topic title="Key Features">
          <p>
            A story of up to 15 slides with a guess to make, a scroll title for your habits, and one of 18 animals at
            the end, pictures of every slide to share, cards on which you choose the facts, and a link to compare with a
            friend. The dashboard shows when you watched by month, hour and weekday, your busiest days and longest
            sittings, every chat, search and comment, ad tracking, logins and shopping, with CSV downloads.
          </p>
        </Info_Topic>

        <Info_Topic title="Complete Privacy Protection">
          <p>
            TTWrapped analyzes your TikTok export 100% client-side in your browser. Your export is never uploaded to
            servers or stored, and all analysis happens locally using JavaScript, with no accounts required and a
            privacy-friendly design. If part of your export cannot be read or is new to TTWrapped, you can choose to
            send an anonymous format report containing only field names, data types and counts, which is published as a
            public GitHub issue. You can also choose to share rough ranges of how far you go with each habit, which are
            only counted, so people can see how they compare. Open source code available for transparency and
            verification.
          </p>
        </Info_Topic>

        <Info_Topic title="How to Use">
          <p>
            Request your TikTok data export from TikTok app settings, download the ZIP file when it is ready (often
            within minutes, sometimes after a few days), and open it in TTWrapped to see your story and your dashboard.
            Works with both formats TikTok offers: JSON in every language, and TXT in English and Dutch. Choose several
            exports together to cover more than the months TikTok puts into one file.
          </p>
        </Info_Topic>
      </div>
    </section>
  );
}

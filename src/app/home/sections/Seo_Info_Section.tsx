import Info_Topic from "./Info_Topic";

export function Seo_Info_Section() {
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="text-xl font-semibold text-foreground">About TTWrapped</h2>

      <div className="mt-4 space-y-6">
        <Info_Topic>
          <p>
            TTWrapped is a free, privacy-focused TikTok Wrapped analytics tool that transforms your TikTok data export
            into beautiful insights and statistics. Similar to Spotify Wrapped, TTWrapped creates an engaging TikTok
            Wrapped slideshow experience showcasing your TikTok activity, watch time, engagement patterns, and
            personalized user profile.
          </p>

          <p>
            Our TikTok data analyzer processes your complete data export including watch history, likes, comments,
            shares, direct messages, shopping activity, and login history. Upload your TikTok JSON file or ZIP archive
            to instantly generate comprehensive analytics dashboards with interactive charts, tables, and
            visualizations.
          </p>
        </Info_Topic>

        <Info_Topic title="Key Features">
          <p>
            Auto-playing Wrapped-style slideshow with 10+ personalized slides, detailed analytics dashboard with
            activity summaries, watch time calculations, session statistics, engagement metrics, ad tracking insights,
            login history analysis, shopping cart review, and user personality categorization across 81 unique profiles
            based on consumption, engagement, sharing, and creation patterns.
          </p>
        </Info_Topic>

        <Info_Topic title="Complete Privacy Protection">
          <p>
            TTWrapped analyzes your TikTok export 100% client-side in your browser. Your export is never uploaded to
            servers or stored, and all analysis happens locally using JavaScript, with no accounts required and a
            privacy-friendly design. If part of your export cannot be read or is new to TTWrapped, you can choose to
            send an anonymous format report containing only field names, data types and counts, which is published as a
            public GitHub issue. Open source code available for transparency and verification.
          </p>
        </Info_Topic>

        <Info_Topic title="How to Use">
          <p>
            Request your TikTok data export from TikTok app settings, download the JSON or ZIP file (typically 1-30 days
            processing time), upload to TTWrapped, and instantly view your personalized Wrapped slideshow followed by
            in-depth analytics. Works with all TikTok data export formats including JSON files and ZIP archives
            containing user data, activity logs, and media information.
          </p>
        </Info_Topic>
      </div>
    </section>
  );
}

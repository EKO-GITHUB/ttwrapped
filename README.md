# TTWrapped

TTWrapped is a web application that analyzes your TikTok data and presents it in a visual "Wrapped" experience, similar to Spotify's year-end summaries. Upload your TikTok data export and discover insights about your viewing habits, interactions, and activity.

## What It Does

TTWrapped processes your TikTok data export to show you:

- **Story**: Up to 15 slides, each with a picture drawn from your own numbers: how many videos came up and how old they were, how long you stayed, your hours, your busiest day, a video that kept coming back, your searches, comments and chats, the animal that stands for what you do most, and a TikTok personality made from your strongest habits. Every slide can be shared as a picture, two cards sum it up with the facts you choose, and a link lets a friend see their numbers beside yours
- **Analytics Dashboard**: When you watched by month, hour and weekday, your busiest days and longest sittings, one search over your searches, comments and messages, every chat person by person, and more. Any list can be saved as a CSV file, made in your browser

[ttwrapped.com/#demo](https://ttwrapped.com/#demo) shows all of it with made-up data.

Your export is analyzed entirely in your browser and is never uploaded to any server. If part of it can't be read or is new to the app, you can optionally send the developer an anonymous format report (field names, data types and counts only), which is published as a public GitHub issue. You can also choose to share rough ranges of how far you go with each habit, which are only counted, so people can see how they compare.

## Getting Started

### Prerequisites

- Node.js 24.x
- pnpm 12.26.0

### Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/EKO-GITHUB/ttwrapped.git
cd ttwrapped
pnpm install
```

### Running the App

Start the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Building for Production

```bash
pnpm build
pnpm start
```

### Contact and feedback on your own deployment

Set `CONTACT_EMAIL` to the **public** address for your site and update the operator name and postal address in [operator.ts](src/lib/operator.ts). Otherwise the legal pages show the original project's details.

The feedback form runs locally without sending mail. Production builds hide it until configured. The simplest setup sends feedback through Amazon SES to an inbox at any provider. You can keep your current email hosting and MX records. Forwarding mail for a custom address through AWS is optional. Follow the [feedback setup](ARCHITECTURE.md#private-feedback-apifeedback) for the Vercel and AWS settings, screenshot screening and reply options.

### Optional Google AdSense

Leave the four AdSense variables unset on your own deployment unless you have your own publisher account.
On Vercel, set `ADSENSE_PUBLISHER_ID` in Production to your `pub-` ID. A deployment then serves `/ads.txt`
for verification even while ads are off. Create two responsive display units, so that AdSense reports each ad apart, and set
`ADSENSE_SLOT_ID` to the ten digits of the one for the banner below the demo and `ADSENSE_RECTANGLE_SLOT_ID` to those of the
one in the instructions. Without both, there are no ads.
The public page checks the canonical origin in [site_url.ts](src/lib/site_url.ts).

In Auto ads, turn on only anchor ads, at the bottom, without dynamic anchors and not on wide screens. Vignettes would cover
the way into the analyzer. Auto optimize can turn other formats on by itself, so turn it off or block those experiments.
All of this only affects the public page, because Google's script is loaded nowhere else.

Keep ads away from buttons, label them and never scroll to one: Google limits accounts for accidental clicks. Your own views
and clicks on the live page count as invalid traffic too, so test with placeholders on a local copy.

Configure Google’s consent and opt-out messages for your site in Privacy & messaging, including
a refusal option and a link to the privacy section at `/terms#section-4`. Check the disclosures for your deployment.
After approval, set `ADSENSE_ENABLED=1` in Production and redeploy. Set it to `0` and redeploy to stop serving ads.

## How to Use

### Step 1: Get Your TikTok Data

1. Open the TikTok app on your phone
2. Go to Settings > Privacy > Download your data
3. Request your data, preferably in JSON format (this may take a few days). TikTok translates TXT exports, and TTWrapped can only read all of them in English and Dutch. In other languages, it finds your watch history and chats
4. Download the ZIP file when ready

### Step 2: Upload Your Data

1. Visit the TTWrapped application
2. Click the upload area or drag and drop your file
3. Upload the full ZIP file, or just a file from inside it: `user_data_tiktok.json`, or a TXT file such as `Watch History.txt`
4. Choose several files, or drop a folder, to join an older export with the new one: TikTok often leaves out what is older than half a year

### Step 3: View Your Results

The app will:

1. Validate your data
2. Play your story
3. Give you pictures to share and a detailed dashboard

## Privacy

Your TikTok export is analyzed entirely in your browser and is never uploaded to any server.
When ads are enabled, only the public landing page uses Google AdSense. Google and its partners may use cookies,
your IP address and visits to this and other sites to measure and personalize ads. Where consent is required,
you can change it in the footer. The analyzer opens in a separate document before you can choose a file.
Google ad scripts never load in the analyzer, demo, comparison links or results.

Besides loading the site itself (hosted on Vercel, including its self-hosted fonts) and the optional advertising described above, your browser only:

- sends anonymous page-view statistics to Vercel Web Analytics. The language of a page is part of its address (such as `/de`), so page views include it;
- loads images referenced in your export, such as your profile photo and post covers, straight from TikTok's servers (their URLs never reach Vercel), and opens links you click;
- hands a picture of your results to the app you pick when you tap Share. Pictures are made in your browser and never show search terms, the names of other people or what you wrote, apart from emoji you use a lot. A card has your own username only if you switch it on;
- hands a link to the app you pick when you compare with a friend. Besides the language of the page, it contains only your TikTok personality and the few numbers listed above the button, after the `#`, which browsers don't send to any server;
- sends a format report, only if you click "Report to developer" and confirm. A report lists the TikTok sections and fields that didn't match, the data types it found, whether the app could still show the part, where it found known ones that TikTok moved (naming only places TTWrapped knows) and whether they still have the expected format, and the fields and sections that are new to TTWrapped, with the names and data types of the fields inside them. New names use only the words listed in [`src/stores/field_names.ts`](src/stores/field_names.ts) and the words of fields TTWrapped already knows; any other word is sent as "?". Reports never include values from your export and are published as public issues in this repository; see `src/lib/schema_report/report_wire_schema.ts` and `src/app/api/schema-report/route.ts` for exactly what the server accepts;
- sends how far you go with each habit, only if you open the list at the end of the story and click "Share". Every line is a range, such as a heart for 1 in 8 to 12 videos, or "none" instead of an exact number, and there is no username, date, video or text with it. The server adds one to the month's count of people in each range and never saves one person's ranges together. The totals are published in this repository once at least 500 people are counted on every line, and comparing you with them happens in your browser; see [`src/lib/habit_counts/scales.ts`](src/lib/habit_counts/scales.ts) for every range and `src/app/api/habit-counts/route.ts` for what the server does with them.

When feedback is enabled, you can send a private message, an optional reply address and one optional screenshot. Nothing from your export is attached automatically. Pressing Send submits the form to the site on Vercel. Amazon Rekognition screens the screenshot before Amazon SES emails the feedback to the site operator. AWS may retain screenshots and use them to improve its AI services. Sites using the optional AWS mail forwarder delete the temporary private S3 copy after filtering or forwarding. A one-day expiration rule covers failed processing or cleanup. Leave personal information out of your message and screenshot. Vercel Blob stores only aggregate counts for rate limiting.

Your browser also keeps the date you went to TikTok's download page from here or said that you've requested your file, for two weeks or until you open your file, so the page can ask whether it is ready. The date never leaves your browser.

The site opens in the language your browser asks for. If you pick another one in the list of languages, a cookie remembers it for up to a year. It contains nothing else.

## Contributing

Contributions are welcome. Please open an issue first to discuss what you would like to change. Issues are public, so never include any part of your TikTok export or screenshots of it.

## License

This project is open source and available under the MIT License.

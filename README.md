# TTWrapped

TTWrapped is a web application that analyzes your TikTok data and presents it in a visual "Wrapped" experience, similar to Spotify's year-end summaries. Upload your TikTok data export and discover insights about your viewing habits, interactions, and activity.

## What It Does

TTWrapped processes your TikTok data export to show you:

- **Slideshow Experience**: An auto-playing presentation highlighting your top stats like videos watched, total watch time, engagement patterns, and a personalized profile type
- **Analytics Dashboard**: Detailed breakdowns of your activity including login history, comments, direct messages, shopping activity, and more

Your export is analyzed entirely in your browser and is never uploaded to any server. If part of it can't be read or is new to the app, you can optionally send the developer an anonymous format report (field names, data types and counts only), which is published as a public GitHub issue.

## Getting Started

### Prerequisites

- Node.js 20 or higher
- npm, pnpm, or yarn

### Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/EKO-GITHUB/ttwrapped.git
cd ttwrapped
npm install
```

### Running the App

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Building for Production

```bash
npm run build
npm start
```

## How to Use

### Step 1: Get Your TikTok Data

1. Open the TikTok app on your phone
2. Go to Settings > Privacy > Download your data
3. Request your data (this may take a few days)
4. Download the ZIP file when ready

### Step 2: Upload Your Data

1. Visit the TTWrapped application
2. Click the upload area or drag and drop your file
3. Upload either the full ZIP file or just the `user_data.json` file inside it

### Step 3: View Your Results

The app will:

1. Validate your data
2. Show you an auto-playing slideshow of your highlights
3. Give you access to a detailed analytics dashboard

## Privacy

Your TikTok export is analyzed entirely in your browser and is never uploaded to any server. Besides loading the site itself (hosted on Vercel, including its self-hosted TikTok Sans font), your browser only:

- sends anonymous page-view statistics to Vercel Web Analytics;
- loads images referenced in your export, such as your profile photo and post covers, straight from TikTok's servers (their URLs never reach Vercel), and opens links you click;
- sends a format report, only if you click "Report to developer" and confirm. A report lists the TikTok sections and fields that didn't match, the data types it found, whether the app could still show the part, where it found known ones that TikTok moved (naming only places TTWrapped knows) and whether they still have the expected format, and the fields and sections that are new to TTWrapped, with the names and data types of the fields inside them. New names use only the words listed in [`src/stores/field_names.ts`](src/stores/field_names.ts) and the words of fields TTWrapped already knows; any other word is sent as "?". Reports never include values from your export and are published as public issues in this repository; see `src/lib/schema_report/report_wire_schema.ts` and `src/app/api/schema-report/route.ts` for exactly what the server accepts.

## Contributing

Contributions are welcome. Please open an issue first to discuss what you would like to change. Issues are public, so never include any part of your TikTok export or screenshots of it.

## License

This project is open source and available under the MIT License.

# TTWrapped

TTWrapped is a web application that analyzes your TikTok data and presents it in a visual "Wrapped" experience, similar to Spotify's year-end summaries. Upload your TikTok data export and discover insights about your viewing habits, interactions, and activity.

## What It Does

TTWrapped processes your TikTok data export to show you:

- **Slideshow Experience**: An auto-playing presentation highlighting your top stats like videos watched, total watch time, engagement patterns, and a personalized profile type
- **Analytics Dashboard**: Detailed breakdowns of your activity including login history, comments, direct messages, shopping activity, and more

Your export is analyzed entirely in your browser and is never uploaded to any server. If part of it can't be read, you can optionally send the developer an anonymous format report (known field names, data types and counts only), which is published as a public GitHub issue.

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
- loads images referenced in your export, such as your profile photo and post covers, from TikTok's servers, and opens links you click. In the dashboard, your profile photo, AI-generated profile image and connected-account photos go through Vercel's image optimization, which receives their URLs, fetches the images and caches resized copies for a limited time;
- sends a format report, only if you click "Report to developer" and confirm. A report lists the TikTok sections and fields TTWrapped already knows that didn't match, the data types it found, and how many unrecognised fields or sections there were (never their names). Reports never include values from your export and are published as public issues in this repository; see `src/lib/schema_report/report_wire_schema.ts` and `src/app/api/schema-report/route.ts` for exactly what the server accepts.

## Contributing

Contributions are welcome. Please open an issue first to discuss what you would like to change. Issues are public, so never include any part of your TikTok export or screenshots of it.

## License

This project is open source and available under the MIT License.

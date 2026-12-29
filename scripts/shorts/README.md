# Divine Pilgrim — 9:16 Promo Shorts & Pinterest Video Pins

Self-contained zero-cost production and staggered scheduling pipeline for Divine Pilgrim's four flagship promo videos (`1080×1920`, `30fps`, H.264 MP4 + AAC audio, calm editorial burned-in captions).

Dependencies live in `scripts/shorts/package.json` so the main Next.js app and Vercel builds stay completely untouched. Output is written to `dist-promo-shorts/` (gitignored).

## One-Time Setup

Requirements:
- Node.js 20+
- `ffmpeg` and `ffprobe` (installed via Homebrew)
- Google Chrome (`/Applications/Google Chrome.app`)

Install the isolated script dependencies:

```bash
cd scripts/shorts && npm install
```

## 1. Generate the 4 Promo Shorts

From the repository root:

```bash
node scripts/shorts/generate-promo-shorts.mjs
```

Useful flags:
- `--base-url=https://www.divinepilgrim.com` — target live site (default) or a local preview server (`http://localhost:3005`)
- `--only=01` — regenerate a single video (`01`, `02`, `03`, or `04`) without overwriting other entries in `manifest.json`
- `--start-date=2027-01-05` — pin the anchor date used to compute the next Tuesday/Friday slots
- `--tts=auto|edge|say` — uses free `msedge-tts` (`en-US-AndrewNeural`) by default with automatic macOS `say` fallback if offline
- `--keep-temp` — keep intermediate `.webm`, voiceover `.mp3`, and caption PNG overlays for inspection

Generated files in `dist-promo-shorts/`:
1. `01-family-almanac.mp4` — `/almanac` (Family Feast-Day Almanac)
2. `02-sacred-audio-library.mp4` — `/library` + `/library/the-imitation-of-christ`
3. `03-quote-postcards.mp4` — `/library/the-confessions` (Tap-to-Define + 1080×1350 quote postcard)
4. `04-sacred-mountains.mp4` — `/sacred-mountains` (Mount of Olives narrated pilgrimage)
5. `manifest.json` — titles, descriptions, UTM links, pinned comments, hashtags, Pinterest copy, and staggered `publishAt` ISO timestamps

### Captions & Audio
- Recordings set `localStorage.setItem('umami.disabled', '1')` so demos never skew live Umami analytics.
- Burned-in serif captions are rendered as transparent `1080×1920` PNG plates via Playwright and composited with FFmpeg `overlay` (no `libass`/`libfreetype` dependency required).
- Voiceover is mixed gently over `public/audio/background/contemplative-1.mp3` ducked underneath the narration.

## 2. Verify Schedule (Dry Run)

```bash
node scripts/shorts/upload-promo-youtube.mjs --dry-run
```

This checks that:
- All 4 MP4 files exist and are non-trivial in size
- Every `publishAt` timestamp is strictly in the future
- Slots follow the staggered cadence: **1 Short every 3–4 days (Tuesday & Friday at 11:00 AM EST / 16:00 UTC)**
- Prints the exact YouTube Data API v3 payloads (`privacyStatus: "private"`, `publishAt`, `selfDeclaredMadeForKids: false`) without making any network calls

## 3. Schedule Uploads on YouTube Shorts

Create an OAuth2 Desktop/Web client with the `https://www.googleapis.com/auth/youtube.upload` scope, obtain a refresh token for your Divine Pilgrim channel, and export:

```bash
export YOUTUBE_CLIENT_ID="your-client-id"
export YOUTUBE_CLIENT_SECRET="your-client-secret"
export YOUTUBE_REFRESH_TOKEN="your-refresh-token"
```

Then run:

```bash
node scripts/shorts/upload-promo-youtube.mjs
```

Receipts (video IDs, URLs, scheduled dates, and pinned comment reminders) are written to `dist-promo-shorts/upload-results.json`.

> **Note:** After each Short goes live, pin the corresponding `pinnedComment` from `manifest.json` in YouTube Studio so viewers can jump straight to the page.

## 4. Reuse the Exact Same MP4s on Pinterest Video Pins

The 4 vertical `1080×1920` MP4s work 1:1 as Pinterest Video Pins (especially strong for keepsakes and quotes).

For each video in `dist-promo-shorts/manifest.json`, create a Video Pin scheduled for the same Tuesday / Friday 11:00 AM EST cadence using:
- **Video file:** `dist-promo-shorts/<file>`
- **Title:** `pinterestTitle`
- **Description:** `pinterestDescription` (includes hashtags)
- **Destination Link:** `pinterestUrlWithUtm` (`?utm_source=pinterest&utm_medium=video_pin&utm_campaign=<slug>` so Umami attributes clicks accurately)

Suggested boards: *Catholic Family & Liturgical Living* (`01`), *Catholic Audiobooks & Prayer* (`02`), *Catholic Quotes & Saints* (`03`), and *Scripture & Holy Land Pilgrimage* (`04`).

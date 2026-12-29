#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_MANIFEST = path.join(REPO_ROOT, 'dist-promo-shorts', 'manifest.json');
const RESULTS_PATH = path.join(REPO_ROOT, 'dist-promo-shorts', 'upload-results.json');

function parseArgs(argv) {
  const args = {
    dryRun: false,
    only: '',
    manifestPath: DEFAULT_MANIFEST,
  };
  for (const raw of argv) {
    if (raw === '--dry-run') args.dryRun = true;
    else if (raw.startsWith('--only=')) args.only = raw.slice('--only='.length).trim().toLowerCase();
    else if (raw.startsWith('--manifest=')) args.manifestPath = path.resolve(raw.slice('--manifest='.length));
  }
  return args;
}

function validateSchedule(videos) {
  const errors = [];
  const nowMs = Date.now();
  const parsed = videos.map((v) => ({
    video: v,
    ms: Date.parse(v.publishAt),
    date: new Date(v.publishAt),
  }));

  for (let i = 0; i < parsed.length; i++) {
    const { video, ms, date } = parsed[i];
    if (Number.isNaN(ms)) {
      errors.push(`${video.slug}: invalid publishAt "${video.publishAt}"`);
      continue;
    }
    if (ms <= nowMs) {
      errors.push(`${video.slug}: publishAt ${video.publishAt} is not in the future`);
    }
    const day = date.getUTCDay();
    const hour = date.getUTCHours();
    const min = date.getUTCMinutes();
    if (day !== 2 && day !== 5) {
      errors.push(`${video.slug}: publishAt ${video.publishAt} is not Tuesday (2) or Friday (5) UTC`);
    }
    if (hour !== 16 || min !== 0) {
      errors.push(`${video.slug}: publishAt ${video.publishAt} is not 16:00 UTC (11:00 AM EST)`);
    }
    if (i > 0 && !Number.isNaN(parsed[i - 1].ms)) {
      const gapDays = (ms - parsed[i - 1].ms) / (24 * 60 * 60 * 1000);
      if (gapDays < 2.9 || gapDays > 4.1) {
        errors.push(`${video.slug}: gap from previous slot is ${gapDays.toFixed(2)} days (expected 3–4 days)`);
      }
    }
  }
  return errors;
}

function buildPayload(video) {
  return {
    snippet: {
      title: video.title,
      description: video.description,
      tags: video.tags || [],
      categoryId: '27', // Education
      defaultLanguage: 'en',
      defaultAudioLanguage: 'en',
    },
    status: {
      privacyStatus: 'private',
      publishAt: video.publishAt,
      selfDeclaredMadeForKids: false,
    },
  };
}

async function getAccessToken({ clientId, clientSecret, refreshToken }) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth2 token refresh failed (${res.status}): ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

async function resumableUploadVideo({ accessToken, video, payload }) {
  const fileBuf = fs.readFileSync(video.path);
  const initRes = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(fileBuf.length),
        'X-Upload-Content-Type': 'video/mp4',
      },
      body: JSON.stringify(payload),
    }
  );
  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`Resumable upload init failed (${initRes.status}): ${errText}`);
  }
  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    throw new Error('YouTube API did not return a resumable upload Location header');
  }

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': String(fileBuf.length),
    },
    body: fileBuf,
  });
  const putText = await putRes.text();
  if (!putRes.ok) {
    throw new Error(`Video binary upload failed (${putRes.status}): ${putText}`);
  }
  return JSON.parse(putText);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(args.manifestPath)) {
    throw new Error(`Manifest not found: ${args.manifestPath}\nRun: node scripts/shorts/generate-promo-shorts.mjs`);
  }
  const manifest = JSON.parse(fs.readFileSync(args.manifestPath, 'utf8'));
  const allVideos = manifest.videos || [];
  if (allVideos.length === 0) {
    throw new Error('Manifest contains no videos.');
  }

  const selected = allVideos.filter((v) => {
    if (!args.only) return true;
    return v.id === args.only || v.slug.includes(args.only);
  });
  if (selected.length === 0) {
    throw new Error(`No videos matched --only=${args.only}`);
  }

  // Validate all MP4 files exist & schedule cadence is staggered Tue/Fri 11:00 AM EST
  const missingFiles = [];
  for (const v of selected) {
    if (!fs.existsSync(v.path) || fs.statSync(v.path).size < 100 * 1024) {
      missingFiles.push(`${v.slug} -> ${v.path}`);
    }
  }
  if (missingFiles.length > 0) {
    throw new Error(`Missing or undersized MP4 files:\n  - ${missingFiles.join('\n  - ')}`);
  }

  const scheduleErrors = validateSchedule(allVideos);
  if (scheduleErrors.length > 0) {
    throw new Error(`Schedule validation failed:\n  - ${scheduleErrors.join('\n  - ')}`);
  }

  console.log(`\nDivine Pilgrim YouTube Shorts Staggered Uploader (${args.dryRun ? 'DRY RUN' : 'LIVE'})`);
  console.log(`Manifest: ${args.manifestPath}`);
  console.log(`Cadence:  ${manifest.cadence}\n`);

  for (const v of selected) {
    const mb = (fs.statSync(v.path).size / 1024 / 1024).toFixed(2);
    console.log(`[Slot ${v.id}] ${v.publishAtEst} (${v.publishAt})`);
    console.log(`  File:    ${v.file} (${mb} MB, ${v.specs?.width}x${v.specs?.height}, ${v.specs?.durationSec}s)`);
    console.log(`  Title:   ${v.title}`);
    console.log(`  Pinned:  ${v.pinnedComment}`);
  }

  if (args.dryRun) {
    console.log('\nPayloads (YouTube Data API v3 videos.insert):');
    for (const v of selected) {
      console.log(`\n--- ${v.slug} ---`);
      console.log(JSON.stringify(buildPayload(v), null, 2));
    }
    console.log('\n[DRY RUN OK] All MP4s exist and staggered Tue/Fri 11:00 AM EST schedule is valid. Zero API calls made.');
    return;
  }

  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  const refreshToken = process.env.YOUTUBE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      'Missing YouTube OAuth2 credentials.\n' +
      'Set YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, and YOUTUBE_REFRESH_TOKEN (see scripts/shorts/README.md).'
    );
  }

  const accessToken = await getAccessToken({ clientId, clientSecret, refreshToken });
  const results = [];
  for (const v of selected) {
    console.log(`\nUploading ${v.file} scheduled for ${v.publishAtEst} ...`);
    const payload = buildPayload(v);
    const uploaded = await resumableUploadVideo({ accessToken, video: v, payload });
    const watchUrl = `https://www.youtube.com/shorts/${uploaded.id}`;
    console.log(`  Uploaded! ID=${uploaded.id}  URL=${watchUrl}`);
    results.push({
      id: v.id,
      slug: v.slug,
      youtubeVideoId: uploaded.id,
      url: watchUrl,
      publishAt: v.publishAt,
      publishAtEst: v.publishAtEst,
      pinnedComment: v.pinnedComment,
    });
  }

  fs.writeFileSync(RESULTS_PATH, JSON.stringify({ uploadedAt: new Date().toISOString(), results }, null, 2));
  console.log(`\nSaved upload receipt to ${RESULTS_PATH}`);
  console.log('Reminder: Post each pinnedComment manually after the Short publishes (or via YouTube Studio).');
}

main().catch((err) => {
  console.error('\n[ERROR]', err.message);
  process.exit(1);
});

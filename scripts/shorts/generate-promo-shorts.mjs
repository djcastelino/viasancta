#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_OUT_DIR = path.join(REPO_ROOT, 'dist-promo-shorts');
const BG_MUSIC_PATH = path.join(REPO_ROOT, 'public', 'audio', 'background', 'contemplative-1.mp3');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const args = {
    baseUrl: 'https://www.divinepilgrim.com',
    only: '',
    startDate: '',
    tts: 'auto', // auto | edge | say
    outDir: DEFAULT_OUT_DIR,
    keepTemp: false,
  };
  for (const raw of argv) {
    if (raw.startsWith('--base-url=')) args.baseUrl = raw.slice('--base-url='.length).replace(/\/+$/, '');
    else if (raw.startsWith('--only=')) args.only = raw.slice('--only='.length).trim().toLowerCase();
    else if (raw.startsWith('--start-date=')) args.startDate = raw.slice('--start-date='.length).trim();
    else if (raw.startsWith('--tts=')) args.tts = raw.slice('--tts='.length).trim().toLowerCase();
    else if (raw.startsWith('--out-dir=')) args.outDir = path.resolve(raw.slice('--out-dir='.length));
    else if (raw === '--keep-temp') args.keepTemp = true;
  }
  return args;
}

// ---------------------------------------------------------------------------
// Staggered Tuesday & Friday 11:00 AM EST (16:00:00Z) scheduler
// ---------------------------------------------------------------------------
function computePublishSlots(count, startDateStr) {
  const now = new Date();
  let cursor;
  if (startDateStr) {
    cursor = new Date(`${startDateStr}T00:00:00.000Z`);
    if (Number.isNaN(cursor.getTime())) {
      throw new Error(`Invalid --start-date value: ${startDateStr} (expected YYYY-MM-DD)`);
    }
  } else {
    // At least 24h in the future so uploads have breathing room before Slot 1
    cursor = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  }

  // Advance to the next Tuesday (UTC day 2) at 16:00:00.000Z (11:00 AM EST)
  const slot1 = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate(), 16, 0, 0, 0));
  while (slot1.getUTCDay() !== 2 || slot1.getTime() <= (startDateStr ? cursor.getTime() - 1 : now.getTime() + 12 * 3600 * 1000)) {
    slot1.setUTCDate(slot1.getUTCDate() + 1);
  }

  const slots = [];
  let current = new Date(slot1.getTime());
  for (let i = 0; i < count; i++) {
    slots.push(new Date(current.getTime()));
    // Tue (2) -> Fri (5) is +3 days; Fri (5) -> Tue (2) is +4 days
    const deltaDays = current.getUTCDay() === 2 ? 3 : 4;
    current = new Date(current.getTime());
    current.setUTCDate(current.getUTCDate() + deltaDays);
  }
  return slots;
}

function formatEstLabel(date) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

// ---------------------------------------------------------------------------
// Shell helpers
// ---------------------------------------------------------------------------
function runCmd(bin, args, { label = bin } = {}) {
  return new Promise((resolve, reject) => {
    const proc = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => { stdout += d.toString(); });
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`${label} exited with code ${code}: ${stderr.slice(-1500)}`));
    });
  });
}

async function probeMedia(filePath) {
  const { stdout } = await runCmd(
    'ffprobe',
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', filePath],
    { label: 'ffprobe' }
  );
  return JSON.parse(stdout);
}

async function getDurationSec(filePath) {
  const info = await probeMedia(filePath);
  return Number(info?.format?.duration || 0);
}

// ---------------------------------------------------------------------------
// Zero-cost TTS synthesis (Edge Neural primary, macOS `say` fallback)
// ---------------------------------------------------------------------------
function normalizeForEdgeTts(text) {
  return String(text)
    .replace(/\$(\d+)/g, '$1 dollars')
    .replace(/—/g, ', ')
    .replace(/–/g, ', ')
    .replace(/&/g, ' and ')
    .replace(/</g, '')
    .replace(/>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function synthesizeEdgeTtsOnce(text, outMp3, { voice = 'en-US-AndrewNeural', rate = '-4%' } = {}) {
  const safeText = normalizeForEdgeTts(text);
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(safeText, { rate });
  const chunks = [];
  await new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, arg) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(arg);
    };
    const timer = setTimeout(() => done(reject, new Error('Edge TTS stream timed out')), 30000);
    audioStream.on('data', (chunk) => chunks.push(chunk));
    audioStream.on('error', (err) => done(reject, err));
    audioStream.on('end', () => done(resolve));
    audioStream.on('close', () => done(resolve));
  });
  try {
    tts.close();
  } catch {
    // ignore close errors
  }
  const buf = Buffer.concat(chunks);
  if (buf.length < 4096) {
    throw new Error(`Edge TTS produced unexpectedly small audio (${buf.length} bytes)`);
  }
  fs.writeFileSync(outMp3, buf);
  return { engine: 'msedge-tts', voice, rate };
}

async function synthesizeEdgeTts(text, outMp3, opts = {}) {
  const maxAttempts = 4;
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await synthesizeEdgeTtsOnce(text, outMp3, opts);
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        console.warn(`  [tts] Edge TTS attempt ${attempt}/${maxAttempts} failed (${err.message}); retrying...`);
        await wait(1500);
      }
    }
  }
  throw lastErr;
}

async function synthesizeMacSay(text, outMp3, { voice = 'Samantha', rate = 158 } = {}) {
  const tmpAiff = outMp3.replace(/\.mp3$/i, '.aiff');
  await runCmd('/usr/bin/say', ['-v', voice, '-r', String(rate), '-o', tmpAiff, text], { label: 'say' });
  await runCmd(
    'ffmpeg',
    ['-y', '-i', tmpAiff, '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '24000', '-ac', '1', outMp3],
    { label: 'ffmpeg-say-to-mp3' }
  );
  try { fs.unlinkSync(tmpAiff); } catch { /* ignore */ }
  return { engine: 'macos-say', voice, rate };
}

async function synthesizeVoiceover(text, outMp3, mode = 'auto') {
  if (mode === 'say') {
    return synthesizeMacSay(text, outMp3);
  }
  try {
    return await synthesizeEdgeTts(text, outMp3);
  } catch (err) {
    if (mode === 'edge') throw err;
    console.warn(`  [tts] Edge TTS unavailable (${err.message}); falling back to macOS say.`);
    return synthesizeMacSay(text, outMp3);
  }
}

// ---------------------------------------------------------------------------
// Caption timing & transparent editorial PNG plates (FFmpeg has no drawtext/libass)
// ---------------------------------------------------------------------------
function buildCaptionTimings(captions, voiceoverDuration, totalDuration) {
  const startPad = 0.25;
  const usable = Math.max(4, voiceoverDuration - startPad - 0.15);
  const weights = captions.map((line) => Math.max(10, line.replace(/\s+/g, ' ').trim().length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let cursor = startPad;
  const items = captions.map((text, idx) => {
    const dur = (weights[idx] / totalWeight) * usable;
    const start = cursor;
    const end = idx === captions.length - 1 ? voiceoverDuration : cursor + dur;
    cursor = end;
    return { text, start, end, isClosing: false };
  });

  if (totalDuration > voiceoverDuration + 0.1) {
    items.push({
      text: 'Free · Zero Login · Always Calm',
      start: voiceoverDuration,
      end: totalDuration,
      isClosing: true,
    });
  }
  return items;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function renderCaptionOverlays(browser, spec, timedCaptions, workDir) {
  const ctx = await browser.newContext({
    viewport: { width: 1080, height: 1920 },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  const overlays = [];

  for (let i = 0; i < timedCaptions.length; i++) {
    const cap = timedCaptions[i];
    const pngPath = path.join(workDir, `caption-${String(i).padStart(2, '0')}.png`);
    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1080px;
    height: 1920px;
    background: transparent;
    overflow: hidden;
    font-family: Georgia, "Times New Roman", serif;
  }
  .top-pill {
    position: absolute;
    bottom: 248px;
    left: 50%;
    transform: translateX(-50%);
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 10px 26px;
    border-radius: 999px;
    background: rgba(42, 29, 41, 0.88);
    border: 1.5px solid rgba(216, 191, 134, 0.72);
    box-shadow: 0 8px 24px rgba(20, 12, 20, 0.28);
    color: #f6eedf;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 21px;
    font-weight: 600;
    letter-spacing: 0.07em;
    white-space: nowrap;
  }
  .top-pill .cross {
    color: #d8bf86;
    font-size: 22px;
    line-height: 1;
  }
  .caption-wrap {
    position: absolute;
    left: 60px;
    right: 60px;
    bottom: ${cap.isClosing ? '326px' : '318px'};
    display: flex;
    justify-content: center;
  }
  .caption-card {
    max-width: 920px;
    padding: ${cap.isClosing ? '32px 46px' : '26px 42px'};
    border-radius: 26px;
    background: ${cap.isClosing ? 'rgba(42, 29, 41, 0.92)' : 'rgba(36, 24, 35, 0.85)'};
    border: 1.5px solid rgba(216, 191, 134, 0.68);
    box-shadow: 0 18px 46px rgba(15, 10, 15, 0.34);
    text-align: center;
    color: #fbf7ee;
  }
  .caption-text {
    font-family: Georgia, "Times New Roman", serif;
    font-size: ${cap.isClosing ? '44px' : '42px'};
    line-height: 1.3;
    letter-spacing: -0.01em;
    font-weight: 400;
  }
  .closing-url {
    margin-top: 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 28px;
    color: #e4cfa0;
    letter-spacing: 0.04em;
  }
  .accent-rule {
    width: 72px;
    height: 2px;
    margin: 0 auto 14px auto;
    background: rgba(216, 191, 134, 0.78);
  }
</style>
</head>
<body>
  <div class="top-pill">
    <span class="cross">✝</span>
    <span>${escapeHtml(spec.badgeText)}</span>
  </div>
  <div class="caption-wrap">
    <div class="caption-card">
      ${cap.isClosing ? '<div class="accent-rule"></div>' : ''}
      <div class="caption-text">${escapeHtml(cap.text)}</div>
      ${cap.isClosing ? `<div class="closing-url">${escapeHtml(spec.displayUrl)}</div>` : ''}
    </div>
  </div>
</body>
</html>`;
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({ path: pngPath, omitBackground: true });
    overlays.push({ pngPath, start: cap.start, end: cap.end });
  }

  await ctx.close();
  return overlays;
}

// ---------------------------------------------------------------------------
// Playwright page helpers (smooth scroll, click ripple, preview modal)
// ---------------------------------------------------------------------------
async function injectHelpers(context) {
  await context.addInitScript(() => {
    try {
      window.localStorage.setItem('umami.disabled', '1');
    } catch {
      // ignore storage errors
    }

    const injectStyle = () => {
      if (document.getElementById('__promo_helpers_style')) return;
      const style = document.createElement('style');
      style.id = '__promo_helpers_style';
      style.textContent = `
        * { scrollbar-width: none !important; }
        *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
        @keyframes __dpRipple {
          0% { transform: translate(-50%, -50%) scale(0.35); opacity: 0.92; }
          100% { transform: translate(-50%, -50%) scale(2.2); opacity: 0; }
        }
        .__dp-ripple {
          position: fixed;
          width: 46px;
          height: 46px;
          border-radius: 999px;
          border: 3px solid #d8bf86;
          background: rgba(216, 191, 134, 0.25);
          pointer-events: none;
          z-index: 2147483646;
          animation: __dpRipple 650ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', injectStyle, { once: true });
    } else {
      injectStyle();
    }

    window.__smoothScrollTo = (targetY, durationMs = 1100, el = null) =>
      new Promise((resolve) => {
        const container = el || window;
        const startY = el ? el.scrollTop : window.scrollY;
        const clampedTarget = Math.max(0, targetY);
        const distance = clampedTarget - startY;
        const start = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        const step = (now) => {
          const progress = Math.min(1, (now - start) / Math.max(1, durationMs));
          const nextY = startY + distance * ease(progress);
          if (el) container.scrollTop = nextY;
          else window.scrollTo(0, nextY);
          if (progress < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });

    window.__ripple = (x, y) => {
      injectStyle();
      const dot = document.createElement('div');
      dot.className = '__dp-ripple';
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      document.body.appendChild(dot);
      setTimeout(() => dot.remove(), 700);
    };
  });
}

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function smoothClick(page, locator, { scroll = true, pauseAfter = 550 } = {}) {
  const target = locator.first();
  if (scroll) {
    await target.scrollIntoViewIfNeeded().catch(() => {});
    await wait(300);
  }
  const box = await target.boundingBox().catch(() => null);
  if (box) {
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.evaluate(({ x, y }) => window.__ripple && window.__ripple(x, y), { x: cx, y: cy });
    await wait(160);
  }
  await target.click();
  if (pauseAfter > 0) await wait(pauseAfter);
}

async function smoothScrollToEl(page, locator, { offsetTop = 36, durationMs = 1100 } = {}) {
  const target = locator.first();
  const y = await target.evaluate((el, off) => {
    const rect = el.getBoundingClientRect();
    return Math.max(0, window.scrollY + rect.top - off);
  }, offsetTop).catch(() => null);
  if (y !== null) {
    await page.evaluate(({ dest, ms }) => window.__smoothScrollTo(dest, ms), { dest: y, ms: durationMs });
  }
}

async function showFloatingImagePreview(page, imagePath, captionTitle, captionSub) {
  const buf = fs.readFileSync(imagePath);
  const dataUrl = `data:image/png;base64,${buf.toString('base64')}`;
  await page.evaluate(({ src, title, sub }) => {
    const existing = document.getElementById('__dp_export_preview');
    if (existing) existing.remove();
    const wrap = document.createElement('div');
    wrap.id = '__dp_export_preview';
    wrap.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 2147483645;
      background: rgba(34, 24, 34, 0.84);
      backdrop-filter: blur(8px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 28px 24px 120px;
      opacity: 0;
      transition: opacity 420ms ease;
    `;
    const frame = document.createElement('div');
    frame.style.cssText = `
      background: #fffdf8;
      padding: 10px;
      border-radius: 14px;
      border: 1.5px solid #d8bf86;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
      max-width: 86%;
      max-height: 62%;
      display: flex;
      flex-direction: column;
      align-items: center;
      transform: scale(0.94);
      transition: transform 480ms cubic-bezier(0.22, 1, 0.36, 1);
    `;
    const img = document.createElement('img');
    img.src = src;
    img.style.cssText = 'max-width: 100%; max-height: 460px; border-radius: 8px; display: block;';
    frame.appendChild(img);

    const meta = document.createElement('div');
    meta.style.cssText = `
      margin-top: 14px;
      text-align: center;
      font-family: Georgia, "Times New Roman", serif;
      color: #fbf7ee;
    `;
    const t = document.createElement('div');
    t.textContent = title;
    t.style.cssText = 'font-size: 16px; letter-spacing: 0.01em; color: #f7eddf;';
    const s = document.createElement('div');
    s.textContent = sub;
    s.style.cssText = 'margin-top: 4px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; letter-spacing: 0.1em; color: #d8bf86; text-transform: uppercase;';
    meta.appendChild(t);
    meta.appendChild(s);

    wrap.appendChild(frame);
    wrap.appendChild(meta);
    document.body.appendChild(wrap);
    requestAnimationFrame(() => {
      wrap.style.opacity = '1';
      frame.style.transform = 'scale(1)';
    });
  }, { src: dataUrl, title: captionTitle, sub: captionSub });
}

// ---------------------------------------------------------------------------
// The 4 flagship promo Short specifications
// ---------------------------------------------------------------------------
const VIDEO_SPECS = [
  {
    id: '01',
    slug: '01-family-almanac',
    filename: '01-family-almanac.mp4',
    route: '/almanac',
    badgeText: 'divinepilgrim.com/almanac',
    displayUrl: 'divinepilgrim.com/almanac',
    title: 'Which Saint Shares Your Birthday? Make a Free Family Feast-Day Poster ✝️',
    voiceover:
      "Ever wonder which saint shares your birthday, wedding day, or your children's baptisms? On DivinePilgrim.com/almanac, enter your family's dates—completely private, nothing ever leaves your device—and it pairs every date with its Catholic feast day and creates a 300-DPI frame-ready heirloom poster in three classic themes. Free, zero login, ready to print for your kitchen wall.",
    captions: [
      'Which saint shares your birthday\nor your wedding day?',
      'Enter your family dates privately\non your own device.',
      'Pairs every date with its\nCatholic saint & feast day.',
      'Three timeless heirloom themes,\nframe-ready at 300 DPI.',
      'Free, zero login,\nready to print at home.',
    ],
    pinnedComment: 'Create your free private Family Feast-Day Almanac → https://www.divinepilgrim.com/almanac',
    hashtags: ['#catholic', '#catholicfamily', '#saints', '#liturgicalliving', '#christian'],
    tags: ['catholic', 'catholic family', 'saints', 'feast day', 'liturgical living', 'family almanac', 'divine pilgrim'],
    pinterestTitle: 'Free Printable Family Feast-Day Almanac Poster (3 Heirloom Themes)',
    async runDemo(page, { baseUrl, workDir }) {
      await page.goto(`${baseUrl}/almanac`, { waitUntil: 'networkidle', timeout: 45000 });
      await wait(450);
      const trimSec = (Date.now() - this.__recordEpoch) / 1000;

      // Show privacy badge & builder intro briefly
      await wait(2400);

      // Click Load Sample Family
      await smoothClick(page, page.locator('button:has-text("Load Sample Family")'), { pauseAfter: 1000 });

      // Scroll smoothly to populated heirloom poster (Ivory Parchment)
      await smoothScrollToEl(page, page.locator('#almanac-print-poster'), { offsetTop: 24, durationMs: 1100 });
      await wait(2400);

      // Toggle to Marian Slate & Cream, then show poster
      await smoothClick(page, page.locator('button:has-text("Marian Slate & Cream")'), { pauseAfter: 700 });
      await smoothScrollToEl(page, page.locator('#almanac-print-poster'), { offsetTop: 24, durationMs: 950 });
      await wait(2400);

      // Toggle to Illuminated Gold & Linen, then show poster
      await smoothClick(page, page.locator('button:has-text("Illuminated Gold & Linen")'), { pauseAfter: 700 });
      await smoothScrollToEl(page, page.locator('#almanac-print-poster'), { offsetTop: 24, durationMs: 950 });
      await wait(2200);

      // Gently pan & zoom onto a feast-day month section with SVG medallions
      const monthSection = page.locator('#almanac-print-poster section').nth(1);
      await smoothScrollToEl(page, monthSection, { offsetTop: 120, durationMs: 950 });
      await monthSection.evaluate((el) => {
        el.style.transition = 'transform 1100ms ease, background-color 800ms ease';
        el.style.transformOrigin = 'center center';
        el.style.transform = 'scale(1.05)';
      }).catch(() => {});
      await wait(2400);
      await monthSection.evaluate((el) => {
        el.style.transform = 'scale(1)';
      }).catch(() => {});

      // Scroll to Download High-Res PNG & capture exported poster
      let downloadedPath = null;
      const downloadPromise = page.waitForEvent('download', { timeout: 15000 }).catch(() => null);
      await smoothClick(page, page.locator('button:has-text("Download High-Res PNG")'), { pauseAfter: 1200 });
      const dl = await downloadPromise;
      if (dl) {
        downloadedPath = path.join(workDir, 'almanac-export.png');
        await dl.saveAs(downloadedPath);
        await showFloatingImagePreview(
          page,
          downloadedPath,
          '2550 × 3300 Print-Ready PNG',
          '100% Private · Generated Locally'
        );
        await wait(3400);
      } else {
        await wait(2200);
      }

      return { trimSec: Math.max(0, trimSec) };
    },
  },
  {
    id: '02',
    slug: '02-sacred-audio-library',
    filename: '02-sacred-audio-library.mp4',
    route: '/library',
    badgeText: 'divinepilgrim.com/library',
    displayUrl: 'divinepilgrim.com/library',
    title: 'No $80/yr Paywall, No Loud Ads—Free Catholic Classics With Sleep Timer 🎧',
    voiceover:
      "Love listening to Catholic classics before bed—like The Imitation of Christ, St. Augustine's Confessions, or St. Teresa's Interior Castle—without paying $80 a year or getting startled by loud YouTube ads? Visit DivinePilgrim.com/library. All eight public-domain classics, read-along text, gentle fade-out sleep timer, and optional cathedral hush—100% free, no account required.",
    captions: [
      'Free Catholic classics before bed —\nno $80/yr paywall or loud ads.',
      'Eight timeless public-domain works,\nbeautifully curated for stillness.',
      'The Imitation of Christ, Confessions,\nInterior Castle & Father Brown.',
      'Gentle fade-out sleep timer &\noptional Cathedral Hush ambience.',
      'Read-along text included.\n100% free, no account required.',
    ],
    pinnedComment: 'Listen free with sleep timer & read-along text → https://www.divinepilgrim.com/library',
    hashtags: ['#catholic', '#audiobooks', '#christianliving', '#prayer', '#saints'],
    tags: ['catholic audiobooks', 'free catholic classics', 'imitation of christ', 'st augustine', 'sleep timer', 'divine pilgrim'],
    pinterestTitle: 'Free Catholic Classics Audio Library — Sleep Timer & Read-Along Text',
    async runDemo(page, { baseUrl }) {
      await page.goto(`${baseUrl}/library`, { waitUntil: 'networkidle', timeout: 45000 });
      await wait(350);
      const trimSec = (Date.now() - this.__recordEpoch) / 1000;

      // Show Sacred Audio Library hero & pan gently over the 8 classic works
      await wait(1400);
      await page.evaluate(() => window.__smoothScrollTo(520, 1400));
      await wait(1200);
      await page.evaluate(() => window.__smoothScrollTo(1080, 1300));
      await wait(1000);

      // Navigate into The Imitation of Christ listening room
      await page.goto(`${baseUrl}/library/the-imitation-of-christ`, { waitUntil: 'networkidle', timeout: 45000 });
      await wait(1600);

      // Scroll to audio player & press Play
      const playBtn = page.locator('button[aria-label="Play chapter"], button[aria-label="Pause chapter"]');
      await smoothScrollToEl(page, page.locator('section[aria-label="Audiobook Player"]'), { offsetTop: 28, durationMs: 900 });
      await wait(500);
      await smoothClick(page, playBtn, { scroll: false, pauseAfter: 900 });

      // Toggle Sleep Timer to 30 min (gentle fade-out)
      const sleepSelect = page.locator('select#sleep-timer-select');
      await sleepSelect.scrollIntoViewIfNeeded().catch(() => {});
      await sleepSelect.selectOption('30');
      await wait(1100);

      // Enable Cathedral Hush ambience & nudge volume slider gently
      await smoothClick(page, page.locator('button:has-text("Cathedral Hush")'), { pauseAfter: 700 });
      const volSlider = page.locator('input#ambience-volume');
      if (await volSlider.count()) {
        await volSlider.fill('0.55').catch(() => {});
        await volSlider.dispatchEvent('input').catch(() => {});
        await wait(900);
      }

      // Switch mobile tab to Read Along & scroll softly through text
      const readTab = page.locator('button[role="tab"]:has-text("Read Along")');
      await smoothClick(page, readTab, { pauseAfter: 1200 });
      await page.evaluate(() => {
        const readSection = document.querySelector('section[aria-label="Read-along text"]');
        if (readSection) {
          window.__smoothScrollTo(window.scrollY + readSection.getBoundingClientRect().top - 24, 750);
        }
      });
      await wait(2400);

      return { trimSec: Math.max(0, trimSec) };
    },
  },
  {
    id: '03',
    slug: '03-quote-postcards',
    filename: '03-quote-postcards.mp4',
    route: '/library/the-confessions',
    badgeText: 'divinepilgrim.com/library',
    displayUrl: 'divinepilgrim.com/library',
    title: 'Turn Timeless Saint Quotes Into Vintage Postcards in 1 Click 📜✨',
    voiceover:
      "When you read St. Augustine or St. Thérèse of Lisieux and find a line that stops you in your tracks, you shouldn't need a design app to share it. Inside DivinePilgrim.com/library, tap any curated passage to generate a vintage editorial quote postcard in one click—free, ready to share with family or save to Pinterest.",
    captions: [
      'When a saint’s line stops you\nin your tracks…',
      'No design app needed to share it\nwith beauty and clarity.',
      'Tap any word to define it\nwhile you read along.',
      'Turn any passage into a vintage\neditorial quote postcard in 1 click.',
      'Free to share on WhatsApp,\nInstagram, or Pinterest.',
    ],
    pinnedComment: 'Create free vintage saint quote postcards → https://www.divinepilgrim.com/library',
    hashtags: ['#catholicquotes', '#staugustine', '#sttherese', '#faith', '#christianquotes'],
    tags: ['catholic quotes', 'st augustine', 'st therese', 'quote postcards', 'pinterest catholic', 'divine pilgrim'],
    pinterestTitle: 'Create Vintage Saint Quote Postcards in 1 Click (Free 1080×1350 PNG)',
    async runDemo(page, { baseUrl, workDir }) {
      await page.goto(`${baseUrl}/library/the-confessions`, { waitUntil: 'networkidle', timeout: 45000 });
      await wait(350);
      const trimSec = (Date.now() - this.__recordEpoch) / 1000;

      // Show St. Augustine header & CC0 artwork
      await wait(1800);

      // Switch to Read Along tab & wait for cleaned chapter text
      const readTab = page.locator('button[role="tab"]:has-text("Read Along")');
      await smoothClick(page, readTab, { pauseAfter: 1200 });

      // Wait briefly for chapter text buttons to populate
      const textSection = page.locator('section[aria-label="Read-along text"]');
      await page.waitForSelector('section[aria-label="Read-along text"] p button', { timeout: 10000 }).catch(() => {});
      await wait(450);

      // Click a meaningful English word to preview Tap-to-Define popover
      const wordClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('section[aria-label="Read-along text"] p button'));
        const preferred = btns.find((b) =>
          /^(praise|restless|heart|wisdom|mercy|grace|truth|heaven|earth|spirit|great)$/i.test(
            (b.textContent || '').replace(/[^a-zA-Z]/g, '')
          )
        );
        const fallback = btns.find((b) => /^[a-zA-Z]{6,}$/.test((b.textContent || '').replace(/[^a-zA-Z]/g, '')));
        const target = preferred || fallback || btns[4];
        if (!target) return false;
        const rect = target.getBoundingClientRect();
        if (window.__ripple) window.__ripple(rect.left + rect.width / 2, rect.top + rect.height / 2);
        target.click();
        return true;
      });
      if (wordClicked) {
        await page.waitForSelector('section[aria-label="Read-along text"] div[role="status"]', { timeout: 4000 }).catch(() => {});
        await smoothScrollToEl(page, textSection, { offsetTop: 20, durationMs: 650 });
        await wait(2400);
      }

      // Scroll to Shareable Quote Postcards section
      const quotesHeading = page.locator('h2:has-text("Shareable Quote Postcards")');
      await smoothScrollToEl(page, quotesHeading, { offsetTop: 42, durationMs: 1000 });
      await wait(1600);

      // Trigger Share Quote Card / Download PNG & capture the generated 1080×1350 postcard
      let dlPromise = page.waitForEvent('download', { timeout: 4000 }).catch(() => null);
      await smoothClick(page, page.locator('button:has-text("Share Quote Card")').first(), { pauseAfter: 700 });
      let dl = await dlPromise;
      if (!dl) {
        dlPromise = page.waitForEvent('download', { timeout: 10000 }).catch(() => null);
        await smoothClick(page, page.locator('button[aria-label^="Download PNG quote card"]').first(), { pauseAfter: 900 });
        dl = await dlPromise;
      }
      if (dl) {
        const cardPath = path.join(workDir, 'quote-postcard.png');
        await dl.saveAs(cardPath);
        await showFloatingImagePreview(
          page,
          cardPath,
          'Vintage Editorial Quote Postcard',
          '1080 × 1350 PNG · Saved Free in 1 Click'
        );
        await wait(5500);
      } else {
        await wait(3000);
      }

      return { trimSec: Math.max(0, trimSec) };
    },
  },
  {
    id: '04',
    slug: '04-sacred-mountains',
    filename: '04-sacred-mountains.mp4',
    route: '/sacred-mountains',
    badgeText: 'divinepilgrim.com/sacred-mountains',
    displayUrl: 'divinepilgrim.com/sacred-mountains',
    title: 'Take a Quiet Audio Pilgrimage to the Sacred Mountains of Scripture ⛰️✝️',
    voiceover:
      'Not everyone can afford a pilgrimage to the Holy Land or Rome—but you can still take five quiet minutes there tonight. Explore the Sacred Mountains and Sacred Trails of Scripture with free narrated audio journeys at DivinePilgrim.com. No signup, no subscription—just stillness, Scripture, and beauty.',
    captions: [
      'Not everyone can travel to\nthe Holy Land or Rome…',
      'Yet you can still take five quiet\nminutes there tonight.',
      'Explore the Sacred Mountains &\nSacred Trails of Scripture.',
      'Free narrated audio journeys,\nscripture, and history.',
      'No signup. No subscription.\nJust stillness, Scripture & beauty.',
    ],
    pinnedComment: 'Begin a free narrated pilgrimage → https://www.divinepilgrim.com/sacred-mountains',
    hashtags: ['#pilgrimage', '#holyland', '#catholic', '#bible', '#faith'],
    tags: ['pilgrimage', 'holy land', 'sacred mountains', 'mount of olives', 'catholic scripture', 'divine pilgrim'],
    pinterestTitle: 'Take a Free Virtual Audio Pilgrimage to Mount of Olives & Sacred Mountains',
    async runDemo(page, { baseUrl }) {
      await page.goto(`${baseUrl}/sacred-mountains`, { waitUntil: 'networkidle', timeout: 45000 });
      await wait(450);
      const trimSec = (Date.now() - this.__recordEpoch) / 1000;

      // Show Sacred Mountains grid & gently pan
      await wait(2400);
      await page.evaluate(() => window.__smoothScrollTo(260, 1200));
      await wait(1400);

      // Select Mount of Olives
      await smoothClick(page, page.locator('text=Mount of Olives').first(), { pauseAfter: 1200 });
      await page.waitForSelector('div[role="dialog"]', { timeout: 10000 });
      await wait(2400);

      // Trigger first Audio Tour Play button inside modal
      const audioPlay = page.locator('div[role="dialog"] button:has-text("Play")').first();
      if (await audioPlay.count()) {
        await smoothClick(page, audioPlay, { scroll: true, pauseAfter: 1800 });
      }

      // Smoothly scroll inside the Mount of Olives modal container
      const modalBody = page.locator('div[role="dialog"] > div').first();
      const scrollPositions = [380, 760, 1180];
      for (const dest of scrollPositions) {
        await modalBody.evaluate((el, y) => window.__smoothScrollTo(y, 1800, el), dest).catch(() => {});
        await wait(2400);
      }

      // Gentle hold on reflection
      await wait(2200);

      return { trimSec: Math.max(0, trimSec) };
    },
  },
];

// ---------------------------------------------------------------------------
// FFmpeg composer (1080×1920 30fps H.264 + AAC + PNG caption overlays)
// ---------------------------------------------------------------------------
async function composeFinalMp4({
  webmPath,
  trimSec,
  voiceoverPath,
  voiceoverDuration,
  totalDuration,
  overlays,
  outMp4,
}) {
  const webmDuration = await getDurationSec(webmPath);
  const effectiveRaw = Math.max(2, webmDuration - trimSec);
  // Fit demo playback smoothly to totalDuration when ratio is gentle
  const ratio = totalDuration / effectiveRaw;
  const ptsFactor = Math.max(0.62, Math.min(1.45, ratio));

  const inputs = [];
  inputs.push('-ss', trimSec.toFixed(2), '-i', webmPath);
  for (const ov of overlays) {
    inputs.push('-i', ov.pngPath);
  }
  const voInputIdx = 1 + overlays.length;
  inputs.push('-i', voiceoverPath);

  const hasBgMusic = fs.existsSync(BG_MUSIC_PATH);
  const bgInputIdx = voInputIdx + 1;
  if (hasBgMusic) {
    inputs.push('-stream_loop', '-1', '-i', BG_MUSIC_PATH);
  }

  const filterParts = [];
  filterParts.push(
    `[0:v]setpts=${ptsFactor.toFixed(4)}*PTS,crop=540:960:0:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.4:5:5:0.0,fps=30,tpad=stop_mode=clone:stop_duration=15,format=yuv420p[base]`
  );

  let lastLabel = 'base';
  overlays.forEach((ov, idx) => {
    const outLabel = `ov${idx}`;
    const s = Math.max(0, ov.start).toFixed(2);
    const e = Math.min(totalDuration, ov.end).toFixed(2);
    filterParts.push(
      `[${lastLabel}][${idx + 1}:v]overlay=0:0:enable='between(t,${s},${e})'[${outLabel}]`
    );
    lastLabel = outLabel;
  });

  // Gentle voiceover leveling + subtle ducked contemplative music bed
  const fadeOutStart = Math.max(0, totalDuration - 1.4).toFixed(2);
  filterParts.push(
    `[${voInputIdx}:a]aresample=48000,volume=1.08,apad=pad_dur=4,afade=t=in:st=0:d=0.08[vo]`
  );
  if (hasBgMusic) {
    filterParts.push(
      `[${bgInputIdx}:a]aresample=48000,volume=0.055,afade=t=in:st=0:d=0.9,afade=t=out:st=${fadeOutStart}:d=1.4[bg]`
    );
    filterParts.push(
      `[vo][bg]amix=inputs=2:duration=first:dropout_transition=2:normalize=0,atrim=0:${totalDuration.toFixed(2)}[aout]`
    );
  } else {
    filterParts.push(`[vo]atrim=0:${totalDuration.toFixed(2)}[aout]`);
  }

  const ffArgs = [
    '-y',
    ...inputs,
    '-filter_complex', filterParts.join(';'),
    '-map', `[${lastLabel}]`,
    '-map', '[aout]',
    '-t', totalDuration.toFixed(2),
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '20',
    '-pix_fmt', 'yuv420p',
    '-r', '30',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-ac', '2',
    '-movflags', '+faststart',
    outMp4,
  ];

  await runCmd('ffmpeg', ffArgs, { label: 'ffmpeg-compose' });
}

// ---------------------------------------------------------------------------
// Main pipeline
// ---------------------------------------------------------------------------
function withUtm(url, source, medium, campaign) {
  const u = new URL(url);
  u.searchParams.set('utm_source', source);
  u.searchParams.set('utm_medium', medium);
  u.searchParams.set('utm_campaign', campaign);
  return u.toString();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(args.outDir, { recursive: true });

  const publishSlots = computePublishSlots(VIDEO_SPECS.length, args.startDate);
  const selectedSpecs = VIDEO_SPECS.filter((spec) => {
    if (!args.only) return true;
    return spec.id === args.only || spec.slug.includes(args.only);
  });

  if (selectedSpecs.length === 0) {
    throw new Error(`No video specs matched --only=${args.only}`);
  }

  const launchOpts = {
    headless: true,
    args: ['--mute-audio', '--disable-dev-shm-usage', '--no-sandbox'],
  };
  if (fs.existsSync(CHROME_PATH)) {
    launchOpts.executablePath = CHROME_PATH;
  }

  console.log(`\nDivine Pilgrim 9:16 Promo Shorts Pipeline`);
  console.log(`Base URL: ${args.baseUrl}`);
  console.log(`Output:   ${args.outDir}`);
  console.log(`Videos:   ${selectedSpecs.map((s) => s.slug).join(', ')}\n`);

  const browser = await chromium.launch(launchOpts);
  const manifestEntries = [];

  // Load any existing manifest entries so --only updates cleanly without dropping others
  const manifestPath = path.join(args.outDir, 'manifest.json');
  const existingById = new Map();
  if (args.only && fs.existsSync(manifestPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      for (const item of prev.videos || []) {
        existingById.set(item.id, item);
      }
    } catch {
      // ignore corrupted previous manifest
    }
  }

  try {
    for (const spec of VIDEO_SPECS) {
      const slotIdx = VIDEO_SPECS.indexOf(spec);
      const publishDate = publishSlots[slotIdx];

      if (args.only && !selectedSpecs.includes(spec)) {
        const prev = existingById.get(spec.id);
        if (prev) manifestEntries.push(prev);
        continue;
      }

      const workDir = path.join(args.outDir, `.tmp-${spec.slug}`);
      fs.rmSync(workDir, { recursive: true, force: true });
      fs.mkdirSync(workDir, { recursive: true });

      console.log(`==> [${spec.id}/04] ${spec.slug}`);
      console.log(`    Scheduled slot: ${publishDate.toISOString()} (${formatEstLabel(publishDate)})`);

      // 1. Synthesize voiceover
      const voPath = path.join(workDir, 'voiceover.mp3');
      const ttsMeta = await synthesizeVoiceover(spec.voiceover, voPath, args.tts);
      const voDuration = await getDurationSec(voPath);
      const totalDuration = Math.min(29.5, Math.max(voDuration + 1.4, 21.0));
      console.log(`    Voiceover (${ttsMeta.engine}, ${ttsMeta.voice}): ${voDuration.toFixed(2)}s -> target ${totalDuration.toFixed(2)}s`);

      // 2. Render transparent caption PNG overlays
      const timedCaptions = buildCaptionTimings(spec.captions, voDuration, totalDuration);
      const overlays = await renderCaptionOverlays(browser, spec, timedCaptions, workDir);

      // 3. Record live Playwright 9:16 demo
      const recDir = path.join(workDir, 'rec');
      fs.mkdirSync(recDir, { recursive: true });
      const recCtx = await browser.newContext({
        viewport: { width: 540, height: 960 },
        deviceScaleFactor: 2,
        locale: 'en-US',
        acceptDownloads: true,
        recordVideo: {
          dir: recDir,
          size: { width: 540, height: 960 },
        },
      });
      await injectHelpers(recCtx);
      const recPage = await recCtx.newPage();
      const recordEpoch = Date.now();
      spec.__recordEpoch = recordEpoch;

      console.log(`    Recording live demo at ${args.baseUrl}${spec.route} ...`);
      const { trimSec } = await spec.runDemo(recPage, { baseUrl: args.baseUrl, workDir });
      const videoHandle = recPage.video();
      await recCtx.close();
      const webmPath = await videoHandle.path();

      // 4. Compose final 1080×1920 30fps H.264/AAC MP4
      const outMp4 = path.join(args.outDir, spec.filename);
      console.log(`    Compositing final MP4 (trim ${trimSec.toFixed(2)}s) ...`);
      await composeFinalMp4({
        webmPath,
        trimSec,
        voiceoverPath: voPath,
        voiceoverDuration: voDuration,
        totalDuration,
        overlays,
        outMp4,
      });

      // 5. Probe final MP4 metadata
      const probe = await probeMedia(outMp4);
      const vStream = probe.streams.find((s) => s.codec_type === 'video');
      const aStream = probe.streams.find((s) => s.codec_type === 'audio');
      const finalDuration = Number(probe.format?.duration || 0);
      const sizeBytes = fs.statSync(outMp4).size;
      console.log(
        `    Done: ${spec.filename} (${vStream?.width}x${vStream?.height}, ${vStream?.codec_name}/${aStream?.codec_name}, ${finalDuration.toFixed(2)}s, ${(sizeBytes / 1024 / 1024).toFixed(2)} MB)\n`
      );

      const targetUrl = `https://www.divinepilgrim.com${spec.route}`;
      const youtubeUrlWithUtm = withUtm(targetUrl, 'youtube', 'shorts', spec.slug);
      const pinterestUrlWithUtm = withUtm(targetUrl, 'pinterest', 'video_pin', spec.slug);

      const description = [
        spec.voiceover,
        '',
        `Try it free (no login): ${youtubeUrlWithUtm}`,
        '',
        spec.hashtags.join(' '),
      ].join('\n');

      const pinterestDescription = [
        spec.voiceover,
        '',
        `Open free on Divine Pilgrim: ${pinterestUrlWithUtm}`,
        '',
        spec.hashtags.join(' '),
      ].join('\n');

      manifestEntries.push({
        id: spec.id,
        slug: spec.slug,
        file: spec.filename,
        path: outMp4,
        route: spec.route,
        targetUrl,
        youtubeUrlWithUtm,
        pinterestUrlWithUtm,
        title: spec.title,
        description,
        pinterestTitle: spec.pinterestTitle,
        pinterestDescription,
        pinnedComment: spec.pinnedComment,
        hashtags: spec.hashtags,
        tags: spec.tags,
        publishAt: publishDate.toISOString(),
        publishAtEst: formatEstLabel(publishDate),
        tts: ttsMeta,
        specs: {
          width: vStream?.width || 0,
          height: vStream?.height || 0,
          videoCodec: vStream?.codec_name || '',
          audioCodec: aStream?.codec_name || '',
          frameRate: vStream?.r_frame_rate || '',
          durationSec: Number(finalDuration.toFixed(2)),
          sizeBytes,
        },
      });

      if (!args.keepTemp) {
        fs.rmSync(workDir, { recursive: true, force: true });
      }
    }
  } finally {
    await browser.close();
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    baseUrl: args.baseUrl,
    cadence: 'Every Tuesday & Friday at 11:00 AM EST (16:00 UTC) — 1 Short every 3–4 days',
    videos: manifestEntries,
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`Manifest written to ${manifestPath}`);
}

main().catch((err) => {
  console.error('\n[ERROR]', err.stack || err.message);
  process.exit(1);
});

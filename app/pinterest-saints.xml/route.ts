import { NextResponse } from "next/server";
import calendarIndex from "@/public/data/trails/calendar-index.json";

export const dynamic = "force-static";

const SITE = "https://www.divinepilgrim.com";

function escXml(str = ""): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function resolveImg(raw?: string): string {
  if (!raw) return `${SITE}/feature_graphic.png`;
  if (raw.startsWith("https://") || raw.startsWith("http://")) return raw;
  if (raw.startsWith("/")) return `${SITE}${encodeURI(raw)}`;
  return `${SITE}/feature_graphic.png`;
}

function imgMime(url: string): string {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".webp")) return "image/webp";
  return "image/png";
}

interface CalendarEntry {
  date?: string;
  id?: string;
  saintName?: string;
  shortTitle?: string;
  feastDay?: string;
  eraSpan?: string;
  stopCount?: number;
  previewImage?: string;
}

export async function GET() {
  const entries = (Array.isArray(calendarIndex) ? calendarIndex : []) as CalendarEntry[];
  const valid = entries.filter((e) => Boolean(e?.id && e?.saintName && e?.previewImage));

  // Select 180 evenly distributed saints across the 365-day liturgical calendar
  // to stay cleanly beneath Pinterest's 200-pin daily RSS ingestion limit.
  const picked = valid.filter((_, i) => i % 2 === 0).slice(0, 180);

  const now = Date.now();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Divine Pilgrim — 365 Sacred Trails of the Saints (Catholic Pilgrimages)</title>
    <link>${SITE}/sacred-trails</link>
    <description>Walk the real historical pilgrimage stops of 365 Catholic Saints and Sacred Feasts with museum-style sacred art, audio narration, and interactive 3D Earth trails.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(now).toUTCString()}</lastBuildDate>
${picked
  .map((entry, idx) => {
    const img = resolveImg(entry.previewImage);
    const mime = imgMime(img);
    const feast = entry.feastDay ? ` (Feast: ${entry.feastDay})` : "";
    const era = entry.eraSpan ? ` ${entry.eraSpan}.` : "";
    const stops = entry.stopCount ? `${entry.stopCount} historic pilgrimage stops` : "historic pilgrimage stops";
    const title = `${entry.saintName}${feast} — Sacred Pilgrimage Trail`;
    const desc = `Walk the ${stops} of ${entry.saintName}.${era} Explore this interactive Catholic virtual pilgrimage with sacred oil-painting artwork and audio narration on DivinePilgrim.com.`;
    const link = `${SITE}/saints/${encodeURIComponent(String(entry.id))}?utm_source=pinterest&utm_medium=rss&utm_campaign=saints`;
    const guid = `${SITE}/saints/${encodeURIComponent(String(entry.id))}`;
    return `    <item>
      <title>${escXml(title)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="false">${escXml(guid)}</guid>
      <description>${escXml(desc)}</description>
      <pubDate>${new Date(now - idx * 3600 * 1000).toUTCString()}</pubDate>
      <enclosure url="${escXml(img)}" type="${mime}" />
      <media:content url="${escXml(img)}" medium="image" />
    </item>`;
  })
  .join("\n")}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

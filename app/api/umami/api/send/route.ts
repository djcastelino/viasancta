import { NextRequest, NextResponse } from "next/server";

const BOT_BEACON_UA_RE =
  /HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium|WebDriver|curl\/|wget\/|python-requests|python-urllib|Go-http-client|scrapy|axios\/|node-fetch|undici|libwww-perl|HttpClient|aiohttp|PostmanRuntime|Lighthouse|PageSpeed|Googlebot|Bingbot|DuckDuckBot|Applebot|Baiduspider|YandexBot|Sogou|Bytespider|PetalBot|SemrushBot|AhrefsBot|MJ12bot|DotBot|OAI-SearchBot|GPTBot|ChatGPT-User|PerplexityBot|Perplexity-User|ClaudeBot|Claude-SearchBot|facebookexternalhit|Facebot|Meta-ExternalAgent|Twitterbot|WhatsApp|LinkedInBot|Pinterestbot|Slackbot/i;

const beaconHits = new Map<string, { windowStart: number; count: number }>();
const BEACON_WINDOW_MS = 60 * 1000;
const BEACON_MAX_PER_WINDOW = 60;
const MAX_TRACKED_IPS = 2000;

function isBurstLimited(ip: string): boolean {
  if (!ip) return false;
  const now = Date.now();
  if (beaconHits.size > MAX_TRACKED_IPS) {
    for (const [key, entry] of beaconHits) {
      if (now - entry.windowStart > BEACON_WINDOW_MS) {
        beaconHits.delete(key);
      }
    }
  }
  const existing = beaconHits.get(ip);
  if (!existing || now - existing.windowStart > BEACON_WINDOW_MS) {
    beaconHits.set(ip, { windowStart: now, count: 1 });
    return false;
  }
  existing.count += 1;
  return existing.count > BEACON_MAX_PER_WINDOW;
}

export async function POST(req: NextRequest) {
  try {
    const userAgent = req.headers.get("user-agent") || "";
    if (userAgent.trim().length < 8 || BOT_BEACON_UA_RE.test(userAgent)) {
      return NextResponse.json({ ok: true, filtered: true }, { status: 200 });
    }

    const clientIp =
      req.headers.get("cf-connecting-ip")?.trim() ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip")?.trim() ||
      "";

    if (isBurstLimited(clientIp)) {
      return NextResponse.json({ ok: true, filtered: true }, { status: 200 });
    }

    const body = await req.text();
    const res = await fetch("http://192.227.172.231:3005/api/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": userAgent,
        ...(clientIp ? { "X-Forwarded-For": clientIp, "CF-Connecting-IP": clientIp } : {}),
      },
      body,
    });
    const data = await res.text();
    return new NextResponse(data, { status: res.status });
  } catch {
    return NextResponse.json({ ok: true });
  }
}

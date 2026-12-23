import { NextRequest } from 'next/server';
import { ServiceError } from './ai';

const SCRAPER_UA_RE =
  /HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium|WebDriver|scrapy|python-requests|python-urllib|curl\/|wget\/|Go-http-client|aiohttp|libwww-perl|sqlmap|nikto|nuclei|zgrab|Bytespider|SemrushBot|AhrefsBot|MJ12bot|DotBot/i;

const rateBuckets = new Map<string, { windowStart: number; count: number }>();
const MAX_TRACKED_KEYS = 2000;

export function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('cf-connecting-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  );
}

export function isAutomatedScraperUa(userAgent: string): boolean {
  const trimmed = userAgent.trim();
  if (!trimmed) return true;
  return SCRAPER_UA_RE.test(trimmed);
}

export interface ApiGuardOptions {
  bucket: string;
  maxRequests: number;
  windowMs: number;
  message?: string;
}

export function guardApiRequest(
  request: NextRequest,
  options: ApiGuardOptions
): void {
  const ua = request.headers.get('user-agent') || '';
  if (isAutomatedScraperUa(ua)) {
    throw new ServiceError('Automated requests to this endpoint are not permitted.', 403);
  }

  const now = Date.now();
  if (rateBuckets.size > MAX_TRACKED_KEYS) {
    for (const [k, v] of rateBuckets) {
      if (now - v.windowStart > options.windowMs) {
        rateBuckets.delete(k);
      }
    }
  }

  const ip = getClientIp(request);
  const key = `${options.bucket}:${ip}`;
  const entry = rateBuckets.get(key);

  if (!entry || now - entry.windowStart > options.windowMs) {
    rateBuckets.set(key, { windowStart: now, count: 1 });
    return;
  }

  entry.count += 1;
  if (entry.count > options.maxRequests) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((entry.windowStart + options.windowMs - now) / 1000)
    );
    throw new ServiceError(
      options.message || 'Too many requests. Please pause a moment and try again.',
      429,
      retryAfterSec
    );
  }
}

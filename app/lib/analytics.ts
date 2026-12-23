const HEADLESS_UA_RE =
  /HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium|WebDriver|SlimerJS|Cypress|Lighthouse|PageSpeed/i;

const IN_APP_UA_RE = /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp/i;

export type ClientChannel = 'twa' | 'in_app' | 'web';

export function isAutomatedOrOptedOutClient(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const disabled = window.localStorage?.getItem('umami.disabled');
    if (disabled === '1' || disabled === 'true') return true;
  } catch {
    // Storage may be unavailable in restricted contexts; do not treat as bot.
  }

  try {
    const nav = window.navigator as Navigator & { webdriver?: boolean };
    if (nav.webdriver === true) return true;

    const ua = nav.userAgent || '';
    if (HEADLESS_UA_RE.test(ua)) return true;

    if (
      Array.isArray(nav.languages) &&
      nav.languages.length === 0 &&
      !nav.language
    ) {
      return true;
    }

    const w = window as unknown as Record<string, unknown>;
    if (
      '__playwright' in w ||
      '__pw_manual' in w ||
      '__nightmare' in w ||
      'callPhantom' in w ||
      '_phantom' in w
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

export function detectClientChannel(): ClientChannel {
  if (typeof window === 'undefined') return 'web';
  try {
    if (document.referrer?.startsWith('android-app://com.divinepilgrim')) {
      return 'twa';
    }
    const ua = window.navigator.userAgent || '';
    if (
      /Android/i.test(ua) &&
      window.matchMedia?.('(display-mode: standalone)').matches
    ) {
      return 'twa';
    }
    if (IN_APP_UA_RE.test(ua)) {
      return 'in_app';
    }
  } catch {
    // Ignore feature-detection errors
  }
  return 'web';
}

export function trackUmami(
  eventName: string,
  data?: Record<string, string | number | boolean>
): void {
  try {
    if (isAutomatedOrOptedOutClient()) return;
    const w = window as unknown as {
      umami?: {
        track?: (
          name: string,
          payload?: Record<string, string | number | boolean>
        ) => void;
      };
    };
    if (w.umami && typeof w.umami.track === 'function') {
      if (data && Object.keys(data).length > 0) {
        w.umami.track(eventName, data);
      } else {
        w.umami.track(eventName);
      }
    }
  } catch {
    // Analytics must never interrupt user experience
  }
}

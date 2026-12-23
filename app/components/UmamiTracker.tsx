'use client';

import { useEffect } from 'react';
import {
  detectClientChannel,
  isAutomatedOrOptedOutClient,
  trackUmami,
} from '@/app/lib/analytics';

const UMAMI_SCRIPT_ID = 'dp-umami-script';
const UMAMI_WEBSITE_ID = '722f5bca-d797-4466-8481-393aa336273b';
const ENGAGED_SESSION_KEY = 'dp_human_engaged';

export default function UmamiTracker() {
  useEffect(() => {
    if (isAutomatedOrOptedOutClient()) return;

    let engaged = false;
    let pendingSend = false;

    try {
      engaged = window.sessionStorage.getItem(ENGAGED_SESSION_KEY) === '1';
    } catch {
      engaged = false;
    }

    const sendEngaged = () => {
      try {
        window.sessionStorage.setItem(ENGAGED_SESSION_KEY, '1');
      } catch {
        // Ignore sessionStorage restrictions in private webviews
      }
      const w = window as unknown as {
        umami?: { track?: (...args: unknown[]) => void };
      };
      if (w.umami && typeof w.umami.track === 'function') {
        pendingSend = false;
        trackUmami('human_engaged', { channel: detectClientChannel() });
      } else {
        pendingSend = true;
      }
    };

    const existing = document.getElementById(UMAMI_SCRIPT_ID) as HTMLScriptElement | null;
    if (!existing) {
      const script = document.createElement('script');
      script.id = UMAMI_SCRIPT_ID;
      script.src = '/api/umami/script';
      script.async = true;
      script.defer = true;
      script.setAttribute('data-host-url', '/api/umami');
      script.setAttribute('data-website-id', UMAMI_WEBSITE_ID);
      script.addEventListener('load', () => {
        if (pendingSend) {
          sendEngaged();
        }
      });
      document.head.appendChild(script);
    }

    if (engaged) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      window.removeEventListener('pointerdown', markEngaged);
      window.removeEventListener('keydown', markEngaged);
      window.removeEventListener('touchstart', markEngaged);
      window.removeEventListener('scroll', onScroll);
    };

    const markEngaged = () => {
      if (engaged) return;
      engaged = true;
      cleanup();
      sendEngaged();
    };

    const onScroll = () => {
      if (window.scrollY > 120) {
        markEngaged();
      }
    };

    window.addEventListener('pointerdown', markEngaged, { passive: true });
    window.addEventListener('keydown', markEngaged);
    window.addEventListener('touchstart', markEngaged, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    timer = setTimeout(() => {
      if (document.visibilityState === 'visible') {
        markEngaged();
      }
    }, 4000);

    return cleanup;
  }, []);

  return null;
}

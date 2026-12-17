'use client';

import { useEffect } from 'react';
import {
  updateDailyReminder,
  useDailyReminder,
  useNotificationPermission,
} from '@/app/lib/dailyReminder';

function localTodayKey(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function localHHMM(now: Date): string {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export default function DailyReminderWatcher() {
  const { reminder } = useDailyReminder();
  const permission = useNotificationPermission();

  useEffect(() => {
    if (!reminder.enabled || permission !== 'granted') return;

    const checkAndNotify = () => {
      const now = new Date();
      const todayKey = localTodayKey(now);
      if (reminder.lastNotifiedDate === todayKey) return;
      if (localHHMM(now) < reminder.time) return;

      updateDailyReminder({ lastNotifiedDate: todayKey });
      try {
        new Notification('Divine Pilgrim — Daily Reflection', {
          body: "Today's Saint, Scripture Challenge, and Sacred Architecture await.",
        });
      } catch {
        /* Ignore Notification construction issues on unsupported browsers. */
      }
    };

    checkAndNotify();
    const timer = window.setInterval(checkAndNotify, 30000);
    return () => window.clearInterval(timer);
  }, [reminder.enabled, reminder.time, reminder.lastNotifiedDate, permission]);

  return null;
}

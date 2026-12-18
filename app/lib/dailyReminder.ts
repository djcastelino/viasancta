'use client';

import { useCallback, useSyncExternalStore } from 'react';

export interface DailyReminderState {
  enabled: boolean;
  time: string;
  lastNotifiedDate: string;
}

export type NotificationPermissionState = NotificationPermission | 'unsupported';

const STORAGE_KEY = 'divinePilgrimDailyReminder';
const CHANGE_EVENT = 'divine-pilgrim-reminder-change';
const PERMISSION_EVENT = 'divine-pilgrim-permission-change';

const DEFAULT_REMINDER: DailyReminderState = {
  enabled: false,
  time: '08:00',
  lastNotifiedDate: '',
};

let cachedRaw: string | null = null;
let cachedState: DailyReminderState = DEFAULT_REMINDER;

function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && /^\d{2}:\d{2}$/.test(value);
}

function getSnapshot(): DailyReminderState {
  if (typeof window === 'undefined') return DEFAULT_REMINDER;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedState;
    cachedRaw = raw;
    if (!raw) {
      cachedState = DEFAULT_REMINDER;
      return cachedState;
    }
    const parsed = JSON.parse(raw) as Partial<DailyReminderState> | null;
    if (!parsed || typeof parsed !== 'object') {
      cachedState = DEFAULT_REMINDER;
      return cachedState;
    }
    cachedState = {
      enabled: Boolean(parsed.enabled),
      time: isValidTime(parsed.time) ? parsed.time : DEFAULT_REMINDER.time,
      lastNotifiedDate:
        typeof parsed.lastNotifiedDate === 'string' ? parsed.lastNotifiedDate : '',
    };
    return cachedState;
  } catch {
    return cachedState;
  }
}

function getServerSnapshot(): DailyReminderState {
  return DEFAULT_REMINDER;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => callback();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

export function updateDailyReminder(patch: Partial<DailyReminderState>): void {
  if (typeof window === 'undefined') return;
  const current = getSnapshot();
  const next: DailyReminderState = {
    enabled: patch.enabled !== undefined ? Boolean(patch.enabled) : current.enabled,
    time: patch.time !== undefined && isValidTime(patch.time) ? patch.time : current.time,
    lastNotifiedDate:
      patch.lastNotifiedDate !== undefined
        ? patch.lastNotifiedDate
        : current.lastNotifiedDate,
  };
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedState = next;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* Ignore storage quota or private browsing errors. */
  }
}

export function formatReminderTime(hhmm: string): string {
  if (!isValidTime(hhmm)) return '8:00 AM';
  const [hoursStr, minsStr] = hhmm.split(':');
  const hours24 = Number(hoursStr);
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minsStr} ${suffix}`;
}

function formatIcsLocalDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}` +
    `${pad(date.getMonth() + 1)}` +
    `${pad(date.getDate())}T` +
    `${pad(date.getHours())}` +
    `${pad(date.getMinutes())}00`
  );
}

function formatIcsUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

export function buildDailyReminderIcs(hhmm: string): string {
  const validTime = isValidTime(hhmm) ? hhmm : DEFAULT_REMINDER.time;
  const [hStr, mStr] = validTime.split(':');
  const now = new Date();
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Number(hStr),
    Number(mStr),
    0,
  );
  if (start.getTime() <= now.getTime()) {
    start.setDate(start.getDate() + 1);
  }
  const end = new Date(start.getTime() + 10 * 60 * 1000);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Divine Pilgrim//Daily Reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:daily-reminder@divinepilgrim.com',
    `DTSTAMP:${formatIcsUtcStamp(now)}`,
    `DTSTART:${formatIcsLocalDateTime(start)}`,
    `DTEND:${formatIcsLocalDateTime(end)}`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:Divine Pilgrim — Daily Scripture & Saint',
    "DESCRIPTION:Pause for today's Saint, Daily Scripture Challenge, and Sacred Architecture at https://www.divinepilgrim.com/?utm_source=calendar&utm_medium=daily_reminder",
    'URL:https://www.divinepilgrim.com/?utm_source=calendar&utm_medium=daily_reminder',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Divine Pilgrim — Daily Scripture & Saint',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadDailyReminderIcs(hhmm: string): void {
  if (typeof window === 'undefined') return;
  const icsContent = buildDailyReminderIcs(hhmm);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'divine-pilgrim-daily-reminder.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getPermissionSnapshot(): NotificationPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

function getPermissionServerSnapshot(): NotificationPermissionState {
  return 'unsupported';
}

function subscribePermission(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => callback();
  window.addEventListener(PERMISSION_EVENT, onChange);
  window.addEventListener('focus', onChange);
  return () => {
    window.removeEventListener(PERMISSION_EVENT, onChange);
    window.removeEventListener('focus', onChange);
  };
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    window.dispatchEvent(new Event(PERMISSION_EVENT));
    return result;
  } catch {
    return Notification.permission;
  }
}

export function useNotificationPermission(): NotificationPermissionState {
  return useSyncExternalStore(
    subscribePermission,
    getPermissionSnapshot,
    getPermissionServerSnapshot,
  );
}

export function useDailyReminder() {
  const reminder = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setEnabled = useCallback((enabled: boolean) => {
    updateDailyReminder({ enabled });
  }, []);

  const setTime = useCallback((time: string) => {
    updateDailyReminder({ time, lastNotifiedDate: '' });
  }, []);

  const downloadCalendar = useCallback(() => {
    downloadDailyReminderIcs(reminder.time);
  }, [reminder.time]);

  return {
    reminder,
    setEnabled,
    setTime,
    downloadCalendar,
  };
}

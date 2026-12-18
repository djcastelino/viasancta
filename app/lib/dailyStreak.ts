'use client';

import { useSyncExternalStore } from 'react';
import { localDateKey, previousLocalDate } from './localCalendar';

export interface DailyStreakState {
  currentStreak: number;
  bestStreak: number;
  lastVisitDate: string;
  totalDays: number;
}

const STORAGE_KEY = 'divinePilgrimDailyStreak';
const CHANGE_EVENT = 'divine-pilgrim-streak-change';

const EMPTY_STREAK: DailyStreakState = {
  currentStreak: 0,
  bestStreak: 0,
  lastVisitDate: '',
  totalDays: 0,
};

let cachedRaw: string | null = null;
let cachedState: DailyStreakState = EMPTY_STREAK;

function parsePositiveInt(val: unknown): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0
    ? Math.floor(val)
    : 0;
}

function getSnapshot(): DailyStreakState {
  if (typeof window === 'undefined') return EMPTY_STREAK;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedState;
    cachedRaw = raw;
    if (!raw) {
      cachedState = EMPTY_STREAK;
      return cachedState;
    }
    const parsed = JSON.parse(raw) as Partial<DailyStreakState> | null;
    if (!parsed || typeof parsed !== 'object') {
      cachedState = EMPTY_STREAK;
      return cachedState;
    }
    cachedState = {
      currentStreak: parsePositiveInt(parsed.currentStreak),
      bestStreak: parsePositiveInt(parsed.bestStreak),
      lastVisitDate:
        typeof parsed.lastVisitDate === 'string' ? parsed.lastVisitDate : '',
      totalDays: parsePositiveInt(parsed.totalDays),
    };
    return cachedState;
  } catch {
    return cachedState;
  }
}

function getServerSnapshot(): DailyStreakState {
  return EMPTY_STREAK;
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

function yesterdayKeyFor(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  if (!y || !m || !d) return localDateKey(previousLocalDate());
  return localDateKey(previousLocalDate(new Date(y, m - 1, d, 12)));
}

export function recordDailyPilgrimageVisit(todayKey?: string): DailyStreakState {
  if (typeof window === 'undefined') return EMPTY_STREAK;
  const today = todayKey || localDateKey();
  const current = getSnapshot();
  if (current.lastVisitDate === today && current.currentStreak >= 1) {
    return current;
  }

  const yesterday = yesterdayKeyFor(today);
  const nextStreak =
    current.lastVisitDate === yesterday ? current.currentStreak + 1 : 1;
  const next: DailyStreakState = {
    currentStreak: nextStreak,
    bestStreak: Math.max(current.bestStreak, nextStreak),
    lastVisitDate: today,
    totalDays: current.totalDays + 1,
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
  return next;
}

export function useDailyPilgrimageStreak(): DailyStreakState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

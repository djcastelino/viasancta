'use client';

import { useSyncExternalStore } from 'react';

export type RecentListeningKind =
  | 'podcast'
  | 'audiobook'
  | 'architecture'
  | 'mountain'
  | 'marian'
  | 'miracle'
  | 'stations'
  | 'doctors';

export interface RecentListeningItem {
  key: string;
  kind: RecentListeningKind;
  title: string;
  subtitle: string;
  href: string;
  playedAt: string;
  positionSec?: number;
  durationSec?: number;
}

export type NewListeningInput = Omit<RecentListeningItem, 'key' | 'playedAt'> & {
  key?: string;
};

const STORAGE_KEY = 'divinePilgrimRecentAudio';
const CHANGE_EVENT = 'divine-pilgrim-recent-audio-change';
const MAX_ITEMS = 5;
const EMPTY: RecentListeningItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: RecentListeningItem[] = EMPTY;

function isValidItem(x: unknown): x is RecentListeningItem {
  if (!x || typeof x !== 'object') return false;
  const item = x as Record<string, unknown>;
  return (
    typeof item.key === 'string' &&
    typeof item.kind === 'string' &&
    typeof item.title === 'string' &&
    typeof item.subtitle === 'string' &&
    typeof item.href === 'string' &&
    typeof item.playedAt === 'string'
  );
}

function getSnapshot(): RecentListeningItem[] {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY;
      return cachedItems;
    }
    const parsed = JSON.parse(raw);
    cachedItems = Array.isArray(parsed) ? parsed.filter(isValidItem).slice(0, MAX_ITEMS) : EMPTY;
    return cachedItems;
  } catch {
    return cachedItems;
  }
}

function getServerSnapshot(): RecentListeningItem[] {
  return EMPTY;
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

function writeItems(next: RecentListeningItem[]): void {
  if (typeof window === 'undefined') return;
  const trimmed = next.slice(0, MAX_ITEMS);
  try {
    const serialized = JSON.stringify(trimmed);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedItems = trimmed;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* Ignore storage quota or private browsing errors. */
  }
}

function cleanSeconds(value?: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) {
    return undefined;
  }
  return Math.floor(value);
}

export function recordListening(input: NewListeningInput): string {
  const key = input.key || `${input.kind}:${input.href}`;
  const current = getSnapshot();
  const existing = current.find((entry) => entry.key === key);
  const item: RecentListeningItem = {
    key,
    kind: input.kind,
    title: input.title,
    subtitle: input.subtitle,
    href: input.href,
    playedAt: new Date().toISOString(),
    positionSec: cleanSeconds(input.positionSec),
    durationSec: cleanSeconds(input.durationSec) ?? existing?.durationSec,
  };
  writeItems([item, ...current.filter((entry) => entry.key !== key)]);
  return key;
}

export function updateListeningProgress(
  key: string | null | undefined,
  positionSec?: number,
  durationSec?: number,
): void {
  if (!key) return;
  const current = getSnapshot();
  const index = current.findIndex((entry) => entry.key === key);
  if (index === -1) return;
  const existing = current[index];
  const updated: RecentListeningItem = {
    ...existing,
    positionSec: cleanSeconds(positionSec),
    durationSec: cleanSeconds(durationSec) ?? existing.durationSec,
  };
  const next = [...current];
  next[index] = updated;
  writeItems(next);
}

export function removeRecentListening(key: string): void {
  const current = getSnapshot();
  if (!current.some((entry) => entry.key === key)) return;
  writeItems(current.filter((entry) => entry.key !== key));
}

export function clearRecentListening(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    cachedRaw = null;
    cachedItems = EMPTY;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* Ignore storage errors. */
  }
}

export function formatAudioTime(seconds?: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 1) {
    return '';
  }
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function useRecentListening() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return {
    items,
    latest: items[0] ?? null,
    remove: removeRecentListening,
    clearAll: clearRecentListening,
  };
}

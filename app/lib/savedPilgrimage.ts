'use client';

import { useCallback, useSyncExternalStore } from 'react';

export type SavedItemKind = 'saint' | 'church' | 'question';

export interface SavedPilgrimageItem {
  key: string;
  kind: SavedItemKind;
  id: string;
  href: string;
  title: string;
  subtitle: string;
  savedAt: string;
}

export type NewSavedItem = Omit<SavedPilgrimageItem, 'key' | 'savedAt'>;

const STORAGE_KEY = 'divinePilgrimSaved';
const CHANGE_EVENT = 'divine-pilgrim-saved-change';
const EMPTY: SavedPilgrimageItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: SavedPilgrimageItem[] = EMPTY;

export function makeSavedKey(kind: SavedItemKind, id: string): string {
  return `${kind}:${id}`;
}

function getSnapshot(): SavedPilgrimageItem[] {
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
    cachedItems = Array.isArray(parsed)
      ? (parsed.filter(
          (x): x is SavedPilgrimageItem =>
            Boolean(x && typeof x.key === 'string' && typeof x.href === 'string' && typeof x.title === 'string')
        ))
      : EMPTY;
    return cachedItems;
  } catch {
    return cachedItems;
  }
}

function getServerSnapshot(): SavedPilgrimageItem[] {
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

function writeItems(next: SavedPilgrimageItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedItems = next;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* Ignore storage quota or private browsing errors. */
  }
}

export function toggleSavedItem(item: NewSavedItem): boolean {
  const key = makeSavedKey(item.kind, item.id);
  const current = getSnapshot();
  const exists = current.some((entry) => entry.key === key);
  if (exists) {
    writeItems(current.filter((entry) => entry.key !== key));
    return false;
  }
  const created: SavedPilgrimageItem = {
    ...item,
    key,
    savedAt: new Date().toISOString(),
  };
  writeItems([created, ...current]);
  return true;
}

export function removeSavedItem(key: string): void {
  const current = getSnapshot();
  if (!current.some((entry) => entry.key === key)) return;
  writeItems(current.filter((entry) => entry.key !== key));
}

export function clearSavedItems(): void {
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

export function useSavedPilgrimage() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const isSaved = useCallback(
    (key: string) => items.some((entry) => entry.key === key),
    [items]
  );

  return {
    items,
    count: items.length,
    isSaved,
    toggle: toggleSavedItem,
    remove: removeSavedItem,
    clearAll: clearSavedItems,
  };
}

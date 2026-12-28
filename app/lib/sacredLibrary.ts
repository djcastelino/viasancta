import rawManifest from '@/src/data/sacredLibrary.json';

export type LibraryFilter =
  | 'All'
  | '5–10 Min Reflections'
  | 'Saints & Doctors'
  | 'Bedtime Stillness'
  | 'Chesterton & Stories';

export const LIBRARY_FILTERS: LibraryFilter[] = [
  'All',
  '5–10 Min Reflections',
  'Saints & Doctors',
  'Bedtime Stillness',
  'Chesterton & Stories',
];

export interface LibraryChapter {
  index: number;
  title: string;
  mp3Url: string;
  durationSec: number;
  durationLabel: string;
}

export interface LibraryArtwork {
  url: string;
  title: string;
  artist: string;
  date: string;
  museum: string;
  license: string;
  sourceUrl: string;
}

export interface LibraryQuote {
  text: string;
  chapterHint: string;
}

export interface LibraryBook {
  slug: string;
  title: string;
  author: string;
  region: string;
  century: string;
  feastDay: string | null;
  filters: Exclude<LibraryFilter, 'All'>[];
  intro: string;
  narrator: string;
  isSoloNarrator: boolean;
  editionTitle: string;
  iaIdentifier: string;
  librivoxUrl: string;
  archiveUrl: string;
  totalDurationSec: number;
  totalDurationLabel: string;
  chapterCount: number;
  chapters: LibraryChapter[];
  artwork: LibraryArtwork;
  gutenbergUrl: string;
  textSectionCount: number;
  quotes: LibraryQuote[];
  relatedSaintId: string | null;
  relatedQuestionSlug: string | null;
}

interface SacredLibraryManifest {
  generatedAt: string;
  books: LibraryBook[];
}

const manifest = rawManifest as unknown as SacredLibraryManifest;

export function getAllLibraryBooks(): LibraryBook[] {
  return Array.isArray(manifest?.books) ? manifest.books : [];
}

export function getLibraryBookBySlug(slug: string): LibraryBook | null {
  const normalized = decodeURIComponent(slug || '').trim().toLowerCase();
  return getAllLibraryBooks().find((b) => b.slug === normalized) || null;
}

export function getLibraryBookBySaintId(saintId: string): LibraryBook | null {
  const normalized = String(saintId || '').trim().toLowerCase();
  return getAllLibraryBooks().find((b) => b.relatedSaintId === normalized) || null;
}

export function getLibraryBookByQuestionSlug(questionSlug: string): LibraryBook | null {
  const normalized = String(questionSlug || '').trim().toLowerCase();
  return (
    getAllLibraryBooks().find((b) => b.relatedQuestionSlug === normalized) || null
  );
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatDurationLong(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0 && m > 0) return `${h} hr ${m} min`;
  if (h > 0) return `${h} hr`;
  return `${Math.max(1, m)} min`;
}

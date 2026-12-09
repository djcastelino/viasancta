import calendarIndexRaw from '@/public/data/trails/calendar-index.json';
import churchesRaw from '@/public/sacred-architecture.json';
import doctorsQuestionsRaw from '@/app/data/doctors-questions.json';

export interface CalendarSaintEntry {
  date: string;
  monthKey: string;
  id: string;
  saintName: string;
  shortTitle: string;
  feastDay: string;
  isFeastDay?: boolean;
  eraSpan: string;
  stopCount: number;
  previewImage: string;
}

export interface SaintStop {
  stopNumber: number;
  title: string;
  subtitle?: string;
  eraLabel?: string;
  ancientPlaceName?: string;
  modernPlaceName?: string;
  modernCountry?: string;
  image?: string;
  imageCaption?: string;
  whatYouCanSeeToday?: string;
  didYouKnowHighlight?: string;
  saintQuote?: string;
  globePlacement?: {
    latDeg: number;
    lngDeg: number;
    regionLabel?: string;
  };
}

export interface SaintDetail extends CalendarSaintEntry {
  trailSubtitle?: string;
  globeHeaderSubtitle?: string;
  completionSummary?: string;
  stops: SaintStop[];
}

export interface ChurchEntry {
  id: number;
  slug: string;
  name: string;
  location: { city: string; country: string };
  built: string;
  architectureStyle: string;
  architects: string[];
  quickFacts: string[];
  images: Array<{ url: string; caption?: string; credit?: string }>;
  history: string;
  architecture: string;
  notableArt: string[];
  visitInfo?: string;
  googleMapsUrl?: string;
}

export interface DoctorQuestionSource {
  id: number;
  author: string;
  workTitle: string;
  edition?: string;
  pdfFilename?: string;
  pdfPageStart?: number;
  pdfPageEnd?: number;
  pageLabel?: string;
  heading?: string;
  excerpt: string;
  pdfUrl?: string;
}

export interface DoctorQuestionEntry {
  slug: string;
  question: string;
  doctorSlug: string;
  category: string;
  summary: string;
  dialogue: Array<{ speaker: 'Claire' | 'Andrew'; text: string }>;
  answer: string;
  followUps: string[];
  sources: DoctorQuestionSource[];
}

export function slugifyText(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'entry'
  );
}

const MONTH_LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  '2026-11': () => import('@/public/data/trails/2026-11.json'),
  '2026-12': () => import('@/public/data/trails/2026-12.json'),
  '2027-01': () => import('@/public/data/trails/2027-01.json'),
  '2027-02': () => import('@/public/data/trails/2027-02.json'),
  '2027-03': () => import('@/public/data/trails/2027-03.json'),
  '2027-04': () => import('@/public/data/trails/2027-04.json'),
  '2027-05': () => import('@/public/data/trails/2027-05.json'),
  '2027-06': () => import('@/public/data/trails/2027-06.json'),
  '2027-07': () => import('@/public/data/trails/2027-07.json'),
  '2027-08': () => import('@/public/data/trails/2027-08.json'),
  '2027-09': () => import('@/public/data/trails/2027-09.json'),
  '2027-10': () => import('@/public/data/trails/2027-10.json'),
  '2027-11': () => import('@/public/data/trails/2027-11.json'),
};

export function getAllSaints(): CalendarSaintEntry[] {
  const list = Array.isArray(calendarIndexRaw)
    ? (calendarIndexRaw as CalendarSaintEntry[])
    : [];
  const seen = new Set<string>();
  return list.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export async function getSaintDetail(id: string): Promise<{
  saint: SaintDetail;
  related: CalendarSaintEntry[];
} | null> {
  const all = getAllSaints();
  const idx = all.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  const entry = all[idx];

  let fullRecord: Record<string, unknown> | null = null;
  const loader = MONTH_LOADERS[entry.monthKey];
  if (loader) {
    try {
      const mod = await loader();
      const rows = Array.isArray(mod.default)
        ? (mod.default as Array<Record<string, unknown>>)
        : [];
      fullRecord = rows.find((r) => String(r?.id || '') === entry.id) || null;
    } catch {
      fullRecord = null;
    }
  }

  const stops = Array.isArray(fullRecord?.stops)
    ? (fullRecord.stops as SaintStop[])
    : [];

  const saint: SaintDetail = {
    ...entry,
    trailSubtitle:
      typeof fullRecord?.trailSubtitle === 'string'
        ? fullRecord.trailSubtitle
        : undefined,
    globeHeaderSubtitle:
      typeof fullRecord?.globeHeaderSubtitle === 'string'
        ? fullRecord.globeHeaderSubtitle
        : undefined,
    completionSummary:
      typeof fullRecord?.completionSummary === 'string'
        ? fullRecord.completionSummary
        : undefined,
    stops,
  };

  const related: CalendarSaintEntry[] = [];
  for (let i = 1; i <= 6 && all.length > 1; i++) {
    related.push(all[(idx + i) % all.length]);
  }

  return { saint, related };
}

export function getAllChurches(): ChurchEntry[] {
  const raw = Array.isArray(churchesRaw) ? churchesRaw : [];
  return raw.map((c) => {
    const item = c as Omit<ChurchEntry, 'slug'>;
    return {
      ...item,
      slug: slugifyText(item.name),
    };
  });
}

export function getChurchBySlugOrId(slugOrId: string): {
  church: ChurchEntry;
  related: ChurchEntry[];
} | null {
  const all = getAllChurches();
  const normalized = decodeURIComponent(slugOrId).trim().toLowerCase();
  const idx = all.findIndex(
    (c) => c.slug === normalized || String(c.id) === normalized
  );
  if (idx === -1) return null;
  const church = all[idx];
  const related: ChurchEntry[] = [];
  for (let i = 1; i <= 6 && all.length > 1; i++) {
    related.push(all[(idx + i) % all.length]);
  }
  return { church, related };
}

export function getAllDoctorQuestions(): DoctorQuestionEntry[] {
  return Array.isArray(doctorsQuestionsRaw)
    ? (doctorsQuestionsRaw as DoctorQuestionEntry[])
    : [];
}

export function getDoctorQuestionBySlug(slug: string): {
  item: DoctorQuestionEntry;
  related: DoctorQuestionEntry[];
} | null {
  const all = getAllDoctorQuestions();
  const idx = all.findIndex((q) => q.slug === slug);
  if (idx === -1) return null;
  const item = all[idx];
  const related: DoctorQuestionEntry[] = [];
  for (let i = 1; i <= 4 && all.length > 1; i++) {
    related.push(all[(idx + i) % all.length]);
  }
  return { item, related };
}

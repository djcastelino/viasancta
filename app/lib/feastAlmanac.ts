import calendarIndexRaw from '@/public/data/trails/calendar-index.json';
import universalFallbackRaw from '@/src/data/universalFeastsFallback.json';
import sacredLibraryRaw from '@/src/data/sacredLibrary.json';

export type MilestoneType =
  | 'Birthday'
  | 'Baptism'
  | 'Wedding Anniversary'
  | 'Memorial'
  | 'Feast Day';

export const MILESTONE_TYPES: MilestoneType[] = [
  'Birthday',
  'Baptism',
  'Wedding Anniversary',
  'Memorial',
  'Feast Day',
];

export type AlmanacThemeId = 'ivory' | 'marian' | 'gold';
export type AlmanacLayout = 'portrait' | 'square';

export type MedallionSymbol =
  | 'chi-rho'
  | 'cross'
  | 'rose'
  | 'dove'
  | 'lily'
  | 'crown'
  | 'star'
  | 'anchor'
  | 'chalice';

export interface AlmanacTheme {
  id: AlmanacThemeId;
  label: string;
  description: string;
  paper: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  rule: string;
  secondary: string;
  footerBg: string;
  footerInk: string;
  footerSub: string;
}

export const ALMANAC_THEMES: Record<AlmanacThemeId, AlmanacTheme> = {
  ivory: {
    id: 'ivory',
    label: 'Ivory Parchment',
    description: 'Warm cream paper, deep charcoal ink, muted burgundy accents',
    paper: '#f9f5eb',
    surface: '#fffdf8',
    ink: '#2d272c',
    muted: '#655c60',
    accent: '#6d2e3d',
    rule: '#d9cebc',
    secondary: '#8f7348',
    footerBg: '#36242b',
    footerInk: '#f9f5eb',
    footerSub: '#d9c093',
  },
  marian: {
    id: 'marian',
    label: 'Marian Slate & Cream',
    description: 'Soft slate-blue border, alabaster ground, silver-blue accents',
    paper: '#f5f7f9',
    surface: '#fbfcfd',
    ink: '#24303c',
    muted: '#596775',
    accent: '#4b647d',
    rule: '#c5d1dc',
    secondary: '#6f8ba6',
    footerBg: '#2b3b4c',
    footerInk: '#f5f7f9',
    footerSub: '#c4d5e5',
  },
  gold: {
    id: 'gold',
    label: 'Illuminated Gold & Linen',
    description: 'Antique linen, deep navy-brown ink, warm gold rules',
    paper: '#f4eee0',
    surface: '#faf6ec',
    ink: '#26232c',
    muted: '#5e564e',
    accent: '#9a7532',
    rule: '#cfb67e',
    secondary: '#2c374b',
    footerBg: '#263042',
    footerInk: '#faf6ec',
    footerSub: '#dfc485',
  },
};

export interface FamilyMilestone {
  id: string;
  name: string;
  type: MilestoneType;
  month: number; // 1..12
  day: number; // 1..31
  year?: string;
}

export interface FamilyAlmanacState {
  title: string;
  subtitle: string;
  milestones: FamilyMilestone[];
}

export interface FeastMatch {
  mmdd: string;
  saintName: string;
  feastTitle: string;
  blessing: string;
  symbol: MedallionSymbol;
  saintId?: string;
  saintHref?: string;
  libraryHref?: string;
  libraryTitle?: string;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function daysInMonth(month: number): number {
  const idx = Math.max(0, Math.min(11, Math.floor(month) - 1));
  return DAYS_IN_MONTH[idx] || 31;
}

export function formatMmDd(month: number, day: number): string {
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

interface CalendarRow {
  id: string;
  saintName: string;
  feastDay: string;
  eraSpan?: string;
  isFeastDay?: boolean;
}

interface FallbackEntry {
  name: string;
  title: string;
  blessing: string;
  symbol: MedallionSymbol;
}

const PREFERRED_OVERLAPS: Record<string, string> = {
  '08-08': 'dominic-de-guzman',
  '09-13': 'john-chrysostom',
  '11-11': 'martin-of-tours',
  '08-14': 'maximilian-kolbe',
  '07-11': 'benedict-of-nursia',
  '10-12': 'carlo-acutis',
  '10-15': 'teresa-of-avila',
  '04-29': 'catherine-of-siena',
  '10-28': 'jude-thaddeus',
  '09-27': 'vincent-de-paul',
  '04-16': 'bernadette-soubirous',
  '11-13': 'frances-xavier-cabrini',
  '10-05': 'faustina-kowalska',
  '05-10': 'damien-of-molokai',
  '09-30': 'jerome-of-stridon',
  '01-02': 'basil-the-great',
  '11-03': 'martin-de-porres',
  '11-17': 'elizabeth-of-hungary',
  '11-15': 'albert-the-great',
  '11-04': 'charles-borromeo',
  '11-10': 'leo-the-great',
  '11-16': 'margaret-of-scotland',
  '10-18': 'luke-the-evangelist',
  '10-17': 'ignatius-of-antioch',
  '10-16': 'margaret-mary-alacoque',
  '02-14': 'cyril-and-methodius',
  '10-09': 'john-henry-newman',
  '11-12': 'josaphat-kuntsevych',
  '04-23': 'george-of-lydda',
  '07-23': 'bridget-of-sweden',
  '06-09': 'ephrem-the-syrian',
  '05-27': 'augustine-of-canterbury',
  '05-06': 'dominic-savio',
};

const MONTH_INDEX: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

function inferSymbol(name: string): MedallionSymbol {
  const n = name.toLowerCase();
  if (/mary|our lady|immaculate|assumption|madonna|guadalupe|lourdes|fátima|fatima|annunciation|visitation/.test(n)) {
    return 'rose';
  }
  if (/pentecost|spirit|francis of assisi|gregory|columba|dove|peace/.test(n)) {
    return 'dove';
  }
  if (/joseph|therese|thérèse|anthony|clare|bernadette|dominic|agatha|lucy|catherine|lily/.test(n)) {
    return 'lily';
  }
  if (/christmas|nativity|epiphany|star|magi|aquinas|augustine|albert|balthasar/.test(n)) {
    return 'star';
  }
  if (/king|queen|helena|louis|elizabeth|margaret|edward|wenceslas|christ the king|crown/.test(n)) {
    return 'crown';
  }
  if (/peter|paul|jude|andrew|nicholas|francis xavier|brendan|anchor|ship/.test(n)) {
    return 'anchor';
  }
  if (/eucharist|corpus|thomas|mass|chalice|vincent|john chrysostom|ignatius/.test(n)) {
    return 'chalice';
  }
  if (/jesus|christ|sacred heart|cross|exaltation|all saints|chi/.test(n)) {
    return 'chi-rho';
  }
  return 'cross';
}

const BLESSINGS_BY_SYMBOL: Record<MedallionSymbol, string> = {
  rose: 'May Our Lady’s gentle intercession keep your home rooted in peace and quiet trust.',
  dove: 'May the Holy Spirit fill every room of your family with peace, wisdom, and grace.',
  lily: 'May simplicity, kindness, and steadfast devotion flourish in every season of your life.',
  star: 'May the light of Christ guide your steps and brighten every gathering around your table.',
  crown: 'May humble service and generous love be the enduring crown of your household.',
  anchor: 'May hope in God anchor your family securely through every joy and storm.',
  chalice: 'May gratitude and shared bread keep your family deeply united in love.',
  'chi-rho': 'May Christ remain the quiet center, joy, and blessing of your home.',
  cross: 'May steadfast faith and compassionate mercy strengthen all whom you love.',
};

const libraryBySaint = new Map<string, { slug: string; title: string }>();
const libBooks = (sacredLibraryRaw as { books?: Array<{ slug: string; title: string; relatedSaintId?: string | null }> }).books || [];
for (const b of libBooks) {
  if (b.relatedSaintId) {
    libraryBySaint.set(b.relatedSaintId.toLowerCase(), {
      slug: b.slug,
      title: b.title,
    });
  }
}

const FEAST_MAP = new Map<string, FeastMatch>();

// 1. Seed from Divine Pilgrim's authentic 365-day saint calendar (matching real liturgical feastDay dates)
const calRows = Array.isArray(calendarIndexRaw) ? (calendarIndexRaw as CalendarRow[]) : [];
const grouped = new Map<string, CalendarRow[]>();

for (const row of calRows) {
  const m = String(row.feastDay || '').match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})\b/i
  );
  if (!m) continue;
  const monthNum = MONTH_INDEX[m[1].toLowerCase()];
  const dayNum = Number(m[2]);
  if (!monthNum || !dayNum || dayNum > 31) continue;
  const key = formatMmDd(monthNum, dayNum);
  if (!grouped.has(key)) grouped.set(key, []);
  grouped.get(key)!.push(row);
}

for (const [mmdd, rows] of grouped.entries()) {
  const preferredId = PREFERRED_OVERLAPS[mmdd];
  const chosen =
    (preferredId ? rows.find((r) => r.id === preferredId) : undefined) ||
    rows.find((r) => r.isFeastDay) ||
    rows[0];
  const symbol = inferSymbol(chosen.saintName);
  const lib = libraryBySaint.get(chosen.id.toLowerCase());
  const cleanEra = String(chosen.eraSpan || '').split('·')[0]?.trim();
  FEAST_MAP.set(mmdd, {
    mmdd,
    saintName: chosen.saintName,
    feastTitle: cleanEra ? `Feast Day · ${cleanEra}` : `Feast Day · ${chosen.feastDay}`,
    blessing: BLESSINGS_BY_SYMBOL[symbol],
    symbol,
    saintId: chosen.id,
    saintHref: `/saints/${encodeURIComponent(chosen.id)}`,
    ...(lib
      ? {
          libraryHref: `/library/${encodeURIComponent(lib.slug)}`,
          libraryTitle: lib.title,
        }
      : {}),
  });
}

// 2. Fill remaining 51 dates (including Feb 29) from universal Catholic fallback dataset
const fallbackEntries = universalFallbackRaw as Record<string, FallbackEntry>;
for (const [mmdd, fb] of Object.entries(fallbackEntries)) {
  if (!FEAST_MAP.has(mmdd)) {
    FEAST_MAP.set(mmdd, {
      mmdd,
      saintName: fb.name,
      feastTitle: fb.title,
      blessing: fb.blessing,
      symbol: fb.symbol,
    });
  }
}

export function matchFeastForDate(month: number, day: number): FeastMatch {
  const safeMonth = Math.max(1, Math.min(12, Math.floor(month) || 1));
  const safeDay = Math.max(1, Math.min(daysInMonth(safeMonth), Math.floor(day) || 1));
  const mmdd = formatMmDd(safeMonth, safeDay);
  const found = FEAST_MAP.get(mmdd);
  if (found) return found;
  return {
    mmdd,
    saintName: 'All Saints of God',
    feastTitle: 'Universal Liturgical Day',
    blessing: 'May the communion of saints intercede for your family today and always.',
    symbol: 'cross',
  };
}

export function groupMilestonesByMonth(
  milestones: FamilyMilestone[]
): Array<{ month: number; monthName: string; items: Array<FamilyMilestone & { feast: FeastMatch }> }> {
  const sorted = [...milestones].sort((a, b) => {
    if (a.month !== b.month) return a.month - b.month;
    if (a.day !== b.day) return a.day - b.day;
    return a.name.localeCompare(b.name);
  });

  const groups: Array<{
    month: number;
    monthName: string;
    items: Array<FamilyMilestone & { feast: FeastMatch }>;
  }> = [];

  for (const item of sorted) {
    let group = groups.find((g) => g.month === item.month);
    if (!group) {
      group = {
        month: item.month,
        monthName: MONTH_NAMES[item.month - 1] || 'January',
        items: [],
      };
      groups.push(group);
    }
    group.items.push({
      ...item,
      feast: matchFeastForDate(item.month, item.day),
    });
  }

  return groups;
}

export const SAMPLE_FAMILY_ALMANAC: FamilyAlmanacState = {
  title: 'The Castelino Family Almanac',
  subtitle: 'In every season, grace remembers our home',
  milestones: [
    { id: 'sample-1', name: 'Deepak & Maya', type: 'Wedding Anniversary', month: 1, day: 24, year: '2016' },
    { id: 'sample-2', name: 'Joseph', type: 'Birthday', month: 3, day: 19, year: '2018' },
    { id: 'sample-3', name: 'Claire', type: 'Baptism', month: 5, day: 13, year: '2020' },
    { id: 'sample-4', name: 'Grandpa Francis', type: 'Memorial', month: 8, day: 28, year: '2019' },
    { id: 'sample-5', name: 'Thérèse', type: 'Feast Day', month: 10, day: 1 },
    { id: 'sample-6', name: 'Luke', type: 'Birthday', month: 10, day: 4, year: '2022' },
    { id: 'sample-7', name: 'Hannah', type: 'Baptism', month: 12, day: 12, year: '2024' },
  ],
};

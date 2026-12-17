import type { Metadata } from 'next';
import Link from 'next/link';
import { Compass, Sparkles } from 'lucide-react';
import { getAllSaints } from '@/app/lib/catalog';
import SaintsDirectoryClient, {
  type SaintDirectoryItem,
} from './SaintsDirectoryClient';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: '365 Catholic Saints & Sacred Trails Archive',
  description:
    'Explore 365 Catholic saints and sacred feasts with historical pilgrimage stops, "Did You Know?" stories, and 2-voice Claire & Andrew podcast discussions.',
  alternates: { canonical: '/saints' },
};

const MONTH_NAMES: Record<string, string> = {
  '2026-11': 'November',
  '2026-12': 'December',
  '2027-01': 'January',
  '2027-02': 'February',
  '2027-03': 'March',
  '2027-04': 'April',
  '2027-05': 'May',
  '2027-06': 'June',
  '2027-07': 'July',
  '2027-08': 'August',
  '2027-09': 'September',
  '2027-10': 'October',
  '2027-11': 'November (Year II)',
};

export default function SaintsDirectoryPage() {
  const directorySaints: SaintDirectoryItem[] = getAllSaints().map(
    ({ id, monthKey, saintName, shortTitle, feastDay, eraSpan, stopCount }) => ({
      id,
      monthKey,
      saintName,
      shortTitle,
      feastDay,
      eraSpan,
      stopCount,
    })
  );

  return (
    <main className="min-h-screen bg-[#f7f4ec] dark:bg-[#231f25] px-4 py-10 text-[#342d35] dark:text-[#eee6da] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]">
          <Link href="/" className="hover:underline">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">365 Saints Archive</span>
        </nav>

        <header className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm sm:p-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#7c5c2e] dark:text-[#d3b984]">
            <Sparkles className="h-4 w-4" />
            <span>365-Day Liturgical Pilgrimage Library</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-4xl">
            365 Catholic Saints &amp; Sacred Trails
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
            Walk the real-world cities, basilicas, and turning points of {directorySaints.length} Catholic saints—complete with historical notes, living shrine guides, and Claire &amp; Andrew podcast discussions.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/sacred-trails"
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54] dark:hover:bg-[#6a4a66]"
            >
              <Compass className="h-4 w-4" />
              <span>Launch Today’s 3D Sacred Trail</span>
            </Link>
            <Link
              href="/churches"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <span>Explore Sacred Churches →</span>
            </Link>
            <Link
              href="/questions"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <span>Catholic Q&amp;A Podcasts →</span>
            </Link>
          </div>
        </header>

        <SaintsDirectoryClient saints={directorySaints} monthNames={MONTH_NAMES} />
      </div>
    </main>
  );
}

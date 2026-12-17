import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, Compass, MapPin, Sparkles } from 'lucide-react';
import { getAllSaints } from '@/app/lib/catalog';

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
  const saints = getAllSaints();
  const grouped = new Map<string, typeof saints>();
  for (const saint of saints) {
    const bucket = grouped.get(saint.monthKey) || [];
    bucket.push(saint);
    grouped.set(saint.monthKey, bucket);
  }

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
            Walk the real-world cities, basilicas, and turning points of {saints.length} Catholic saints—complete with historical notes, living shrine guides, and Claire &amp; Andrew podcast discussions.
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

        <div className="mt-6 flex flex-wrap gap-2">
          {Array.from(grouped.keys()).map((mk) => (
            <a
              key={mk}
              href={`#month-${mk}`}
              className="rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#2c2630] px-3 py-1.5 text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:border-[#a58b60] dark:hover:border-[#d3b984]"
            >
              {MONTH_NAMES[mk] || mk}
            </a>
          ))}
        </div>

        <div className="mt-8 space-y-10">
          {Array.from(grouped.entries()).map(([monthKey, items]) => (
            <section key={monthKey} id={`month-${monthKey}`}>
              <h2 className="mb-4 flex items-center gap-2 border-b border-[#dcd5c9] dark:border-[#49404a] pb-2 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
                <Calendar className="h-5 w-5 text-[#866c42] dark:text-[#d3b984]" />
                <span>{MONTH_NAMES[monthKey] || monthKey}</span>
                <span className="ml-auto text-xs font-sans font-semibold text-[#746b70] dark:text-[#bbafb8]">
                  {items.length} saints
                </span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((saint) => (
                  <Link
                    key={saint.id}
                    href={`/saints/${encodeURIComponent(saint.id)}`}
                    className="group flex flex-col justify-between rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-4 transition hover:border-[#866c42] dark:hover:border-[#d3b984] hover:shadow-sm"
                  >
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
                        Feast: {saint.feastDay}
                      </div>
                      <h3 className="mt-1 font-serif text-lg font-normal text-[#342d35] dark:text-[#eee6da] group-hover:text-[#422d40] dark:group-hover:text-[#e4cda0]">
                        {saint.saintName}
                      </h3>
                      <p className="mt-1 text-xs text-[#746b70] dark:text-[#bbafb8]">{saint.eraSpan}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#422d40] dark:text-[#d3b984]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {saint.stopCount} stops
                      </span>
                      <span>Read &amp; Listen →</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

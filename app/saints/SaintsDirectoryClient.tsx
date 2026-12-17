'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Search, X } from 'lucide-react';

export interface SaintDirectoryItem {
  id: string;
  monthKey: string;
  saintName: string;
  shortTitle: string;
  feastDay: string;
  eraSpan: string;
  stopCount: number;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function SaintCard({ saint }: { saint: SaintDirectoryItem }) {
  return (
    <Link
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
  );
}

export default function SaintsDirectoryClient({
  saints,
  monthNames,
}: {
  saints: SaintDirectoryItem[];
  monthNames: Record<string, string>;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const indexed = useMemo(
    () =>
      saints.map((saint) => ({
        saint,
        searchText: normalizeSearch(
          [
            saint.saintName,
            saint.shortTitle,
            saint.feastDay,
            saint.eraSpan,
            monthNames[saint.monthKey] || '',
          ].join(' ')
        ),
      })),
    [saints, monthNames]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, SaintDirectoryItem[]>();
    for (const saint of saints) {
      const bucket = map.get(saint.monthKey) || [];
      bucket.push(saint);
      map.set(saint.monthKey, bucket);
    }
    return Array.from(map.entries());
  }, [saints]);

  const trimmed = query.trim();

  const filtered = useMemo(() => {
    if (!trimmed) return saints;
    const tokens = normalizeSearch(trimmed).split(/\s+/).filter(Boolean);
    return indexed
      .filter(({ searchText }) => tokens.every((tok) => searchText.includes(tok)))
      .map(({ saint }) => saint);
  }, [trimmed, indexed, saints]);

  const clearAndFocus = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <>
      <div className="mt-6 relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#746b70] dark:text-[#bbafb8]"
        />
        <input
          ref={inputRef}
          type="text"
          role="searchbox"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search 365 saints"
          placeholder="Search saints by name, feast day, region, or era (e.g. Therese, Italy, August)..."
          className="w-full rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] py-3 pl-10 pr-11 text-sm sm:text-base text-[#342d35] dark:text-[#eee6da] placeholder:text-[#746b70] dark:placeholder:text-[#bbafb8] focus:border-[#422d40] dark:focus:border-[#d3b984] focus:outline-none transition-colors"
        />
        {query.length > 0 && (
          <button
            type="button"
            onClick={clearAndFocus}
            aria-label="Clear search"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-lg text-[#746b70] dark:text-[#bbafb8] hover:bg-[#f7f4ec] dark:hover:bg-[#352e3a] hover:text-[#342d35] dark:hover:text-[#eee6da] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {trimmed ? (
        <div className="mt-6">
          <div
            aria-live="polite"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#5e565d] dark:text-[#d5cbd3]"
          >
            <span>
              Showing <strong className="text-[#342d35] dark:text-[#eee6da]">{filtered.length}</strong> of{' '}
              {saints.length} saints for “{trimmed}”
            </span>
            <button
              type="button"
              onClick={clearAndFocus}
              className="font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline cursor-pointer"
            >
              Clear search
            </button>
          </div>

          {filtered.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((saint) => (
                <SaintCard key={saint.id} saint={saint} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-8 text-center">
              <p className="font-serif text-xl text-[#342d35] dark:text-[#eee6da]">
                No saints matched “{trimmed}”.
              </p>
              <p className="mt-2 text-sm text-[#746b70] dark:text-[#bbafb8]">
                Try a first name, country, century, or feast month.
              </p>
              <button
                type="button"
                onClick={clearAndFocus}
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-2.5 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54] dark:hover:bg-[#6a4a66] transition-colors cursor-pointer"
              >
                Show all {saints.length} saints
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            {grouped.map(([mk]) => (
              <a
                key={mk}
                href={`#month-${mk}`}
                className="rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#2c2630] px-3 py-1.5 text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:border-[#a58b60] dark:hover:border-[#d3b984]"
              >
                {monthNames[mk] || mk}
              </a>
            ))}
          </div>

          <div className="mt-8 space-y-10">
            {grouped.map(([monthKey, items]) => (
              <section key={monthKey} id={`month-${monthKey}`}>
                <h2 className="mb-4 flex items-center gap-2 border-b border-[#dcd5c9] dark:border-[#49404a] pb-2 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
                  <Calendar className="h-5 w-5 text-[#866c42] dark:text-[#d3b984]" />
                  <span>{monthNames[monthKey] || monthKey}</span>
                  <span className="ml-auto text-xs font-sans font-semibold text-[#746b70] dark:text-[#bbafb8]">
                    {items.length} saints
                  </span>
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((saint) => (
                    <SaintCard key={saint.id} saint={saint} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}

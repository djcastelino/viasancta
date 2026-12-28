'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Clock, Headphones } from 'lucide-react';
import {
  formatDurationLong,
  LIBRARY_FILTERS,
  type LibraryBook,
  type LibraryFilter,
} from '@/app/lib/sacredLibrary';

export default function SacredLibraryClient({
  books,
}: {
  books: LibraryBook[];
}) {
  const [activeFilter, setActiveFilter] = useState<LibraryFilter>('All');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const visibleBooks = useMemo(() => {
    if (activeFilter === 'All') return books;
    return books.filter((b) => b.filters.includes(activeFilter));
  }, [books, activeFilter]);

  return (
    <div className="mt-8">
      {/* Calm Filter Pills */}
      <div
        className="flex flex-wrap items-center justify-center gap-2"
        role="group"
        aria-label="Filter Sacred Audio Library"
      >
        {LIBRARY_FILTERS.map((filter) => {
          const active = activeFilter === filter;
          const count =
            filter === 'All'
              ? books.length
              : books.filter((b) => b.filters.includes(filter)).length;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              aria-pressed={active}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold tracking-wide transition cursor-pointer ${
                active
                  ? 'border-[#422d40] dark:border-[#b69b64] bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
                  : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984]'
              }`}
            >
              <span>{filter}</span>
              <span
                className={`font-mono text-[11px] ${
                  active ? 'text-[#d8bf86]' : 'text-[#746b70] dark:text-[#bbafb8]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Curated Books Grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibleBooks.map((book) => {
          const imageFailed = Boolean(brokenImages[book.slug]);
          return (
            <Link
              key={book.slug}
              href={`/library/${encodeURIComponent(book.slug)}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] transition hover:border-[#866c42] dark:hover:border-[#d3b984] hover:shadow-md"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#efe9dc] dark:bg-[#352e3a]">
                {!imageFailed && book.artwork?.url ? (
                  <img
                    src={book.artwork.url}
                    alt={`${book.artwork.title} — ${book.title}`}
                    loading="lazy"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [book.slug]: true }))
                    }
                    className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-[#7c5c2e] dark:text-[#d3b984]">
                    <BookOpen className="h-8 w-8" strokeWidth={1.1} aria-hidden="true" />
                    <span className="mt-2 font-serif text-sm">{book.title}</span>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1f1821]/80 via-[#1f1821]/25 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-medium text-[#f7f4ec]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1f1821]/70 px-2.5 py-1 backdrop-blur-sm">
                    <Headphones className="h-3 w-3 text-[#d8bf86]" aria-hidden="true" />
                    <span>{book.chapterCount} ch</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1f1821]/70 px-2.5 py-1 backdrop-blur-sm">
                    <Clock className="h-3 w-3 text-[#d8bf86]" aria-hidden="true" />
                    <span>{formatDurationLong(book.totalDurationSec)}</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#866c42] dark:text-[#d3b984]">
                    {book.author}
                  </p>
                  <h2 className="mt-1.5 font-serif text-2xl font-normal leading-snug text-[#342d35] dark:text-[#eee6da]">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#746b70] dark:text-[#bbafb8]">
                    {book.century}
                    {book.feastDay ? ` · Feast: ${book.feastDay}` : ''}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
                    {book.intro}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#e9e2d4] dark:border-[#49404a] pt-3.5 text-xs font-semibold text-[#422d40] dark:text-[#d3b984]">
                  <span>Open Listening Room</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

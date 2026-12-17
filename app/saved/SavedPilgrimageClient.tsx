'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bookmark,
  Compass,
  Headphones,
  Landmark,
  MessageCircle,
  Trash2,
  X,
} from 'lucide-react';
import {
  useSavedPilgrimage,
  type SavedItemKind,
} from '@/app/lib/savedPilgrimage';
import { formatAudioTime, useRecentListening } from '@/app/lib/recentListening';

type FilterTab = 'all' | SavedItemKind;

const KIND_META: Record<
  SavedItemKind,
  { label: string; Icon: typeof Compass }
> = {
  saint: { label: 'Saint', Icon: Compass },
  church: { label: 'Sacred Church', Icon: Landmark },
  question: { label: 'Catholic Q&A', Icon: MessageCircle },
};

export default function SavedPilgrimageClient() {
  const { items, remove, clearAll } = useSavedPilgrimage();
  const {
    items: recentItems,
    remove: removeRecent,
    clearAll: clearRecent,
  } = useRecentListening();
  const [filter, setFilter] = useState<FilterTab>('all');

  const counts = useMemo(
    () => ({
      all: items.length,
      saint: items.filter((i) => i.kind === 'saint').length,
      church: items.filter((i) => i.kind === 'church').length,
      question: items.filter((i) => i.kind === 'question').length,
    }),
    [items]
  );

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.kind === filter)),
    [items, filter]
  );

  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'saint', label: 'Saints', count: counts.saint },
    { id: 'church', label: 'Churches', count: counts.church },
    { id: 'question', label: 'Q&A', count: counts.question },
  ];

  return (
    <div className="mt-6">
      {recentItems.length > 0 && (
        <section
          aria-label="Continue listening"
          className="mb-8 rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#2c2630] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
              <Headphones className="h-4 w-4" aria-hidden="true" />
              <span>Continue Listening</span>
            </div>
            <button
              type="button"
              onClick={clearRecent}
              className="text-xs font-semibold text-[#746b70] dark:text-[#bbafb8] hover:text-[#422d40] dark:hover:text-[#e4cda0] transition cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentItems.slice(0, 3).map((item) => {
              const pos = formatAudioTime(item.positionSec);
              const dur = formatAudioTime(item.durationSec);
              const timeDetail = pos
                ? dur
                  ? ` · ${pos} / ${dur}`
                  : ` · Paused at ${pos}`
                : '';
              return (
                <div
                  key={item.key}
                  className="flex flex-col justify-between rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#231f25] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#866c42] dark:text-[#d3b984]">
                        {item.subtitle}
                        {timeDetail}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeRecent(item.key)}
                        aria-label={`Dismiss ${item.title}`}
                        className="grid h-7 w-7 -mt-1 -mr-1 shrink-0 place-items-center rounded-lg text-[#746b70] dark:text-[#bbafb8] hover:bg-[#f3eee3] dark:hover:bg-[#352e3a] transition cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h2 className="mt-1.5 font-serif text-lg font-normal leading-snug text-[#342d35] dark:text-[#eee6da]">
                      {item.title}
                    </h2>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#e9e2d4] dark:border-[#49404a]">
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
                    >
                      <span>Resume</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter saved items"
        >
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[#422d40] dark:border-[#6a4a66] bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
                    : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] ${
                    active
                      ? 'text-[#d8bf86]'
                      : 'text-[#746b70] dark:text-[#bbafb8]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] px-3.5 py-2 text-xs font-semibold text-[#746b70] dark:text-[#bbafb8] hover:border-[#8a3b2c] hover:text-[#8a3b2c] dark:hover:border-[#f0a392] dark:hover:text-[#f0a392] transition cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear all</span>
          </button>
        )}
      </div>

      {visible.length > 0 ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => {
            const meta = KIND_META[item.kind] || KIND_META.saint;
            const Icon = meta.Icon;
            return (
              <article
                key={item.key}
                className="group flex flex-col justify-between rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5 transition hover:border-[#866c42] dark:hover:border-[#d3b984] hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(item.key)}
                      aria-label={`Remove ${item.title} from My Pilgrimage`}
                      className="grid h-8 w-8 -mt-1 -mr-1 place-items-center rounded-lg text-[#746b70] dark:text-[#bbafb8] hover:bg-[#f7f4ec] dark:hover:bg-[#352e3a] hover:text-[#342d35] dark:hover:text-[#eee6da] transition cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <h2 className="mt-2 font-serif text-xl font-normal leading-snug text-[#342d35] dark:text-[#eee6da]">
                    <Link
                      href={item.href}
                      className="hover:text-[#422d40] dark:hover:text-[#e4cda0] hover:underline"
                    >
                      {item.title}
                    </Link>
                  </h2>

                  {item.subtitle && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#746b70] dark:text-[#bbafb8]">
                      {item.subtitle}
                    </p>
                  )}
                </div>

                <div className="mt-4 border-t border-[#e9e2d4] dark:border-[#49404a] pt-3">
                  <Link
                    href={item.href}
                    className="inline-flex items-center text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
                  >
                    Open →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-8 text-center sm:p-10">
          <Bookmark
            size={26}
            strokeWidth={1.2}
            className="mx-auto text-[#866c42] dark:text-[#d3b984]"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
            {items.length === 0
              ? 'Your pilgrimage list is empty'
              : 'Nothing saved in this category yet'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#746b70] dark:text-[#bbafb8]">
            {items.length === 0
              ? 'Tap “Save to My Pilgrimage” on any saint trail, sacred church, or Catholic Q&A podcast to keep it handy here.'
              : 'Switch back to All to see your other saved items, or explore more below.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {items.length > 0 && filter !== 'all' && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-4 py-2.5 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54] dark:hover:bg-[#6a4a66] cursor-pointer"
              >
                Show all saved ({items.length})
              </button>
            )}
            <Link
              href="/saints"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-2.5 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <Compass className="h-4 w-4 text-[#866c42] dark:text-[#d3b984]" />
              <span>365 Saints Archive</span>
            </Link>
            <Link
              href="/churches"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-2.5 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <Landmark className="h-4 w-4 text-[#866c42] dark:text-[#d3b984]" />
              <span>Sacred Churches</span>
            </Link>
            <Link
              href="/questions"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-2.5 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <MessageCircle className="h-4 w-4 text-[#866c42] dark:text-[#d3b984]" />
              <span>Catholic Q&amp;A</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

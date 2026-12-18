'use client';

import { Bookmark } from 'lucide-react';
import { trackUmami } from '@/app/lib/analytics';
import {
  makeSavedKey,
  useSavedPilgrimage,
  type NewSavedItem,
} from '@/app/lib/savedPilgrimage';

export default function SavePilgrimageButton({
  item,
  className = '',
}: {
  item: NewSavedItem;
  className?: string;
}) {
  const { isSaved, toggle } = useSavedPilgrimage();
  const key = makeSavedKey(item.kind, item.id);
  const saved = isSaved(key);

  return (
    <button
      type="button"
      onClick={() => {
        const nextSaved = toggle(item);
        trackUmami('pilgrimage_item_saved', {
          kind: item.kind,
          id: item.id,
          saved: nextSaved,
        });
      }}
      aria-pressed={saved}
      className={`${
        saved
          ? 'inline-flex items-center gap-2 rounded-xl border border-[#b69b64] dark:border-[#d3b984] bg-[#fbf6ea] dark:bg-[#332a24] px-4 py-3 text-sm font-semibold text-[#7c5c2e] dark:text-[#d3b984] hover:bg-[#f4ebd6] dark:hover:bg-[#3e332b] transition cursor-pointer'
          : 'inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644] transition cursor-pointer'
      } ${className}`.trim()}
    >
      <Bookmark
        className="h-4 w-4"
        fill={saved ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      <span>{saved ? 'Saved' : 'Save to My Pilgrimage'}</span>
    </button>
  );
}

'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { shareOrDownloadSaintCard } from '@/app/lib/dailyShareCard';

export default function ShareSaintCardButton({
  saintId,
  saintName,
  feastDay,
  eraSpan,
  subtitle,
  summary,
  quote,
}: {
  saintId: string;
  saintName: string;
  feastDay: string;
  eraSpan: string;
  subtitle?: string;
  summary?: string;
  quote?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'shared' | 'downloaded'>('idle');

  const handleShareCard = async () => {
    const outcome = await shareOrDownloadSaintCard({
      saintId,
      saintName,
      feastDay,
      eraSpan,
      subtitle,
      summary,
      quote,
    });
    if (outcome === 'shared' || outcome === 'downloaded') {
      setStatus(outcome);
      window.setTimeout(() => setStatus('idle'), 3000);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleShareCard()}
      className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644] transition cursor-pointer"
    >
      {status === 'idle' ? (
        <Share2 className="h-4 w-4 text-[#866c42] dark:text-[#d3b984]" aria-hidden="true" />
      ) : (
        <Check className="h-4 w-4 text-[#866c42] dark:text-[#d3b984]" aria-hidden="true" />
      )}
      <span>
        {status === 'shared'
          ? 'Card shared'
          : status === 'downloaded'
            ? '9:16 card saved'
            : 'Share 9:16 Card'}
      </span>
    </button>
  );
}

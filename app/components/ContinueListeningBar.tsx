'use client';

import Link from 'next/link';
import { ArrowUpRight, Headphones, X } from 'lucide-react';
import { formatAudioTime, useRecentListening } from '@/app/lib/recentListening';

export default function ContinueListeningBar() {
  const { latest, remove } = useRecentListening();

  if (!latest) return null;

  const pos = formatAudioTime(latest.positionSec);
  const dur = formatAudioTime(latest.durationSec);
  const timeDetail = pos ? (dur ? ` · ${pos} / ${dur}` : ` · Paused at ${pos}`) : '';

  return (
    <section className="pilgrim-continue" aria-label="Continue listening">
      <div className="pilgrim-continue-card">
        <div className="pilgrim-continue-main">
          <span className="pilgrim-continue-icon" aria-hidden="true">
            <Headphones size={18} strokeWidth={1.3} />
          </span>
          <div className="pilgrim-continue-copy">
            <p className="pilgrim-eyebrow">CONTINUE LISTENING</p>
            <h3>{latest.title}</h3>
            <p className="pilgrim-continue-meta">
              {latest.subtitle}
              {timeDetail}
            </p>
          </div>
        </div>

        <div className="pilgrim-continue-actions">
          <Link href={latest.href} className="pilgrim-continue-cta">
            <span>Resume</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => remove(latest.key)}
            className="pilgrim-continue-dismiss"
            aria-label={`Dismiss ${latest.title}`}
          >
            <X size={16} strokeWidth={1.4} />
          </button>
        </div>
      </div>
    </section>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import AskDoctorsClient from './AskDoctorsClient';

export const metadata: Metadata = {
  title: 'Ask the Doctors of the Church — Guided by Andrew',
  description:
    'Explore the timeless teachings of St. Augustine, St. Thomas Aquinas, St. Jerome, St. John Chrysostom, St. Francis de Sales, St. Teresa of Ávila, St. Thérèse of Lisieux, St. Ignatius of Antioch, St. Irenaeus, and more—strictly grounded in 17 pre-1929 public-domain PDFs.',
  alternates: {
    canonical: '/ask-the-doctors',
  },
};

export default function AskTheDoctorsPage() {
  return (
    <div className="min-h-screen bg-[#f7f4ec] dark:bg-[#231f25] text-[#342d35] dark:text-[#eee6da] selection:bg-[#422d40]/20 dark:selection:bg-[#d3b984]/25">
      <main className="pt-4 pb-24">
        <AskDoctorsClient />
        <div className="mx-auto mt-10 max-w-4xl px-4 text-center">
          <Link
            href="/library"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#d6c29b] dark:border-[#5e4d37] bg-[#fbf6ea] dark:bg-[#2c2630] px-5 py-2 text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:border-[#866c42] dark:hover:border-[#d3b984]"
          >
            Explore 8 full classic audiobooks in the Sacred Audio Library →
          </Link>
        </div>
      </main>
    </div>
  );
}

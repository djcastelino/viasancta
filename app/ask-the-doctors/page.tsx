import type { Metadata } from 'next';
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
      </main>
    </div>
  );
}

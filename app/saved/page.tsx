import type { Metadata } from 'next';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import SavedPilgrimageClient from './SavedPilgrimageClient';

export const metadata: Metadata = {
  title: 'My Pilgrimage — Saved Favorites',
  description:
    'Revisit your saved Catholic saints, sacred churches, and Ask the Doctors Q&A podcasts on Divine Pilgrim.',
  alternates: { canonical: '/saved' },
};

export default function SavedPilgrimagePage() {
  return (
    <main className="min-h-screen bg-[#f7f4ec] dark:bg-[#231f25] px-4 py-10 text-[#342d35] dark:text-[#eee6da] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]"
        >
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">My Pilgrimage</span>
        </nav>

        <header className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm sm:p-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#7c5c2e] dark:text-[#d3b984]">
            <Bookmark className="h-4 w-4" />
            <span>Saved on This Device</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-4xl">
            My Pilgrimage
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
            Bookmark saints, sacred churches, and Catholic Q&amp;A podcasts as you
            explore. Everything is stored privately on this device—no account
            needed.
          </p>
        </header>

        <SavedPilgrimageClient />
      </div>
    </main>
  );
}

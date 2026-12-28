import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, Headphones, Sparkles } from 'lucide-react';
import { getAllLibraryBooks } from '@/app/lib/sacredLibrary';
import SacredLibraryClient from './SacredLibraryClient';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Sacred Audio Library — Free Catholic & Christian Classic Audiobooks',
  description:
    'A calm, distraction-free Catholic and Christian classic listening and reading room featuring The Confessions, Imitation of Christ, Story of a Soul, Interior Castle, Chesterton, and more — 100% free public-domain audio and text.',
  alternates: { canonical: '/library' },
  openGraph: {
    title: 'Sacred Audio Library | Divine Pilgrim',
    description:
      'Listen to and read 8 complete public-domain Catholic & Christian classics with sleep timer, ambience mixer, tap-to-define dictionary, and shareable quote postcards.',
    url: 'https://www.divinepilgrim.com/library',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sacred Audio Library | Divine Pilgrim',
    description:
      '8 timeless public-domain Catholic & Christian classic audiobooks and reading rooms — free, zero login.',
  },
};

export default function SacredLibraryPage() {
  const books = getAllLibraryBooks();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': 'https://www.divinepilgrim.com/library#collection',
        name: 'Sacred Audio Library',
        url: 'https://www.divinepilgrim.com/library',
        description:
          'Curated public-domain Catholic and Christian classic audiobooks with read-along text, gentle fade-out sleep timer, and shareable quote postcards.',
        inLanguage: 'en',
        isAccessibleForFree: true,
        publisher: {
          '@type': 'Organization',
          name: 'Divine Pilgrim',
          url: 'https://www.divinepilgrim.com',
        },
      },
      {
        '@type': 'ItemList',
        itemListElement: books.map((book, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Audiobook',
            name: book.title,
            author: { '@type': 'Person', name: book.author },
            url: `https://www.divinepilgrim.com/library/${encodeURIComponent(book.slug)}`,
            image: book.artwork?.url?.startsWith('http')
              ? book.artwork.url
              : `https://www.divinepilgrim.com${book.artwork?.url}`,
            isAccessibleForFree: true,
            inLanguage: 'en',
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://www.divinepilgrim.com/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Sacred Audio Library',
            item: 'https://www.divinepilgrim.com/library',
          },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-[#f7f4ec] dark:bg-[#231f25] px-4 py-10 text-[#342d35] dark:text-[#eee6da] sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-6xl">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]"
        >
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span>/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">
            Sacred Audio Library
          </span>
        </nav>

        <header className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#866c42] dark:text-[#d3b984]">
            <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
            <span>FREE PUBLIC-DOMAIN LISTENING &amp; READING ROOM</span>
          </div>
          <h1 className="mt-3 font-serif text-4xl font-normal tracking-tight text-[#342d35] dark:text-[#eee6da] sm:text-5xl">
            Sacred Audio <em>Library</em>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
            Settle into stillness with eight timeless Catholic and Christian
            classics — paired with classic public-domain art, read-along text,
            a gentle fade-out sleep timer, optional ambience, and shareable
            quote postcards.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#746b70] dark:text-[#bbafb8]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#866c42] dark:text-[#d3b984]" aria-hidden="true" />
              LibriVox &amp; Internet Archive Audio
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-[#866c42] dark:text-[#d3b984]" aria-hidden="true" />
              Project Gutenberg Read-Along Text
            </span>
          </div>
        </header>

        <SacredLibraryClient books={books} />

        <footer className="mt-14 border-t border-[#dcd5c9] dark:border-[#49404a] pt-8 text-center text-xs leading-relaxed text-[#746b70] dark:text-[#bbafb8]">
          <p>
            Every recording, painting, and text in the Sacred Audio Library is
            in the public domain (LibriVox / Internet Archive, Project
            Gutenberg, and CC0 museum collections). No account or payment
            required.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-4">
            <Link href="/ask-the-doctors" className="font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline">
              Ask the Doctors →
            </Link>
            <Link href="/saints" className="font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline">
              365 Saints Archive →
            </Link>
            <Link href="/questions" className="font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline">
              Catholic Q&amp;A →
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}

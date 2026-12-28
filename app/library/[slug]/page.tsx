import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Compass, MessageCircle } from 'lucide-react';
import {
  formatDurationLong,
  getAllLibraryBooks,
  getLibraryBookBySlug,
} from '@/app/lib/sacredLibrary';
import ListeningRoomClient from './ListeningRoomClient';

export const revalidate = 86400;

export function generateStaticParams() {
  return getAllLibraryBooks().map((book) => ({ slug: book.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const book = getLibraryBookBySlug(slug);
  if (!book) return { title: 'Audiobook Not Found' };

  const desc = `${book.title} by ${book.author} — ${book.chapterCount} free public-domain audio chapters (${formatDurationLong(book.totalDurationSec)}) with read-along text, sleep timer, and shareable quote postcards.`;

  const absoluteArtUrl = book.artwork?.url
    ? book.artwork.url.startsWith('http')
      ? book.artwork.url
      : `https://www.divinepilgrim.com${book.artwork.url}`
    : undefined;

  return {
    title: `${book.title} by ${book.author} — Free Audiobook & Text`,
    description: desc.slice(0, 160),
    alternates: { canonical: `/library/${encodeURIComponent(book.slug)}` },
    openGraph: {
      title: `${book.title} — Sacred Audio Library | Divine Pilgrim`,
      description: desc.slice(0, 160),
      url: `https://www.divinepilgrim.com/library/${encodeURIComponent(book.slug)}`,
      images: absoluteArtUrl ? [{ url: absoluteArtUrl }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${book.title} by ${book.author} — Free Audiobook`,
      description: desc.slice(0, 160),
      images: absoluteArtUrl ? [absoluteArtUrl] : undefined,
    },
  };
}

export default async function LibraryBookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const book = getLibraryBookBySlug(slug);
  if (!book) notFound();

  const canonicalUrl = `https://www.divinepilgrim.com/library/${encodeURIComponent(book.slug)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Audiobook',
        '@id': `${canonicalUrl}#audiobook`,
        name: book.title,
        author: { '@type': 'Person', name: book.author },
        readBy: { '@type': 'Person', name: book.narrator },
        description: book.intro,
        url: canonicalUrl,
        image: book.artwork?.url?.startsWith('http')
          ? book.artwork.url
          : `https://www.divinepilgrim.com${book.artwork?.url}`,
        inLanguage: 'en',
        isAccessibleForFree: true,
        duration: `PT${Math.max(1, Math.round(book.totalDurationSec / 60))}M`,
        abridged: false,
        publisher: {
          '@type': 'Organization',
          name: 'Divine Pilgrim',
          url: 'https://www.divinepilgrim.com',
        },
        associatedMedia: {
          '@type': 'AudioObject',
          contentUrl: book.chapters[0]?.mp3Url,
          encodingFormat: 'audio/mpeg',
          name: `${book.title} — ${book.chapters[0]?.title || 'Chapter 1'}`,
        },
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
          {
            '@type': 'ListItem',
            position: 3,
            name: book.title,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-[#f7f4ec] dark:bg-[#231f25] px-4 py-8 text-[#342d35] dark:text-[#eee6da] sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-6xl">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]"
        >
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span>/</span>
          <Link href="/library" className="hover:underline">
            Sacred Audio Library
          </Link>
          <span>/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">{book.title}</span>
        </nav>

        <ListeningRoomClient book={book} />

        {/* Cross-Links to Related Divine Pilgrim Guides */}
        <section className="mt-10 rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#2c2630] p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#866c42] dark:text-[#d3b984]">
            Continue Your Pilgrimage
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {book.relatedSaintId && (
              <Link
                href={`/saints/${encodeURIComponent(book.relatedSaintId)}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-4 py-2.5 text-sm font-semibold text-[#f7f4ec] hover:bg-[#302430] dark:hover:bg-[#6a4a66]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Explore {book.author}&rsquo;s Saint Trail</span>
              </Link>
            )}
            {book.relatedQuestionSlug && (
              <Link
                href={`/questions/${encodeURIComponent(book.relatedQuestionSlug)}`}
                className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#352e3a] px-4 py-2.5 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984]"
              >
                <MessageCircle className="h-4 w-4 text-[#866c42] dark:text-[#d3b984]" aria-hidden="true" />
                <span>Read &amp; Listen: Related Catholic Q&amp;A</span>
              </Link>
            )}
            <Link
              href="/ask-the-doctors"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#352e3a] px-4 py-2.5 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984]"
            >
              <span>Ask the Doctors of the Church →</span>
            </Link>
          </div>
        </section>

        <div className="mt-8">
          <Link
            href="/library"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Sacred Audio Library</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

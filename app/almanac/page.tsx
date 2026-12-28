import type { Metadata } from 'next';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import AlmanacStudioClient from './AlmanacStudioClient';
import './almanac.css';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Family Feast-Day Almanac — Free Printable Catholic Keepsake Poster',
  description:
    'Create a private, print-ready Catholic family feast-day poster matching birthdays, baptisms, weddings, and memorials to 365 saints and feasts. 100% local in your browser — 300 DPI PNG & PDF export.',
  alternates: { canonical: '/almanac' },
  openGraph: {
    title: 'Family Feast-Day Almanac | Divine Pilgrim',
    description:
      'Turn your family milestones into a framed Catholic heirloom poster — zero login, zero uploads, 3 heirloom themes, and instant 300 DPI PNG export.',
    url: 'https://www.divinepilgrim.com/almanac',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Family Feast-Day Almanac | Divine Pilgrim',
    description:
      '100% private Catholic feast-day poster studio with 300 DPI PNG and PDF print export.',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      '@id': 'https://www.divinepilgrim.com/almanac#app',
      name: 'Family Feast-Day Almanac',
      url: 'https://www.divinepilgrim.com/almanac',
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Web',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      description:
        'A 100% private, browser-based Catholic keepsake poster studio that pairs family birthdays, baptisms, anniversaries, and memorials with liturgical feast days and exports 300 DPI print-ready PNGs or PDFs.',
      publisher: {
        '@type': 'Organization',
        name: 'Divine Pilgrim',
        url: 'https://www.divinepilgrim.com',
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
          name: 'Family Feast-Day Almanac',
          item: 'https://www.divinepilgrim.com/almanac',
        },
      ],
    },
  ],
};

export default function FamilyAlmanacPage() {
  return (
    <main className="almanac-page-shell min-h-screen overflow-x-hidden bg-[#f7f4ec] dark:bg-[#231f25] px-4 py-10 text-[#342d35] dark:text-[#eee6da] sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-6xl">
        <nav
          aria-label="Breadcrumb"
          className="almanac-no-print mb-5 flex flex-wrap items-center gap-2 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]"
        >
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span>/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">
            Family Feast-Day Almanac
          </span>
        </nav>

        <header className="almanac-no-print mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#866c42] dark:text-[#d3b984]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>FREE HEIRLOOM POSTER STUDIO</span>
          </div>
          <h1 className="mt-3 font-serif text-4xl font-normal tracking-tight text-[#342d35] dark:text-[#eee6da] sm:text-5xl">
            Family Feast-Day <em>Almanac</em>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
            Gather your family’s birthdays, baptisms, wedding anniversaries, and
            memorials into one framed Catholic keepsake calendar — paired
            automatically with 366 days of saints, inline liturgical medallions,
            and blessings.
          </p>
        </header>

        <AlmanacStudioClient />

        <section className="almanac-no-print mx-auto mt-14 max-w-3xl border-t border-[#dcd5c9] dark:border-[#49404a] pt-8 text-center text-xs leading-relaxed text-[#746b70] dark:text-[#bbafb8]">
          <h2 className="font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da]">
            How It Works &amp; Your Privacy
          </h2>
          <p className="mt-2">
            Every date, name, and motif is stored strictly inside your browser’s
            local storage and rendered directly to a 300 DPI PNG (`2550 × 3300`
            Letter portrait or `1600 × 1600` square) using HTML5 Canvas. Nothing
            is uploaded to a server, no login is required, and no watermarks are
            added.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-4">
            <Link
              href="/saints"
              className="font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
            >
              Browse 365 Saints →
            </Link>
            <Link
              href="/library"
              className="font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
            >
              Sacred Audio Library →
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Compass, Globe, MapPin, Quote, Sparkles } from 'lucide-react';
import { getSaintDetail } from '@/app/lib/catalog';
import { getLibraryBookBySaintId } from '@/app/lib/sacredLibrary';
import PodcastDiscussionPlayer from '@/app/components/PodcastDiscussionPlayer';
import SavePilgrimageButton from '@/app/components/SavePilgrimageButton';
import ShareSaintCardButton from '@/app/components/ShareSaintCardButton';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await getSaintDetail(decodeURIComponent(id));
  if (!data) {
    return { title: 'Saint Not Found' };
  }
  const { saint } = data;
  const desc =
    saint.completionSummary ||
    `Explore ${saint.saintName}'s ${saint.stopCount}-stop historical pilgrimage trail (${saint.eraSpan}), feast day ${saint.feastDay}, and listen to a 2-voice Claire & Andrew podcast.`;

  return {
    title: `${saint.saintName} — Pilgrimage Stops & Podcast`,
    description: desc.slice(0, 160),
    alternates: { canonical: `/saints/${encodeURIComponent(saint.id)}` },
    openGraph: {
      title: `${saint.saintName} — Sacred Pilgrimage & Podcast`,
      description: desc.slice(0, 160),
      images: saint.previewImage ? [{ url: saint.previewImage }] : undefined,
    },
  };
}

export default async function SaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getSaintDetail(decodeURIComponent(id));
  if (!data) notFound();

  const { saint, related } = data;
  const libraryBook = getLibraryBookBySaintId(saint.id);
  const facts = saint.stops
    .map((s) => s.didYouKnowHighlight)
    .filter((x): x is string => Boolean(x && x.trim()))
    .slice(0, 4);
  const firstQuote = saint.stops.find((s) => s.saintQuote)?.saintQuote || '';
  const story = [
    saint.completionSummary,
    saint.stops
      .map((s) => `${s.title} (${s.modernPlaceName || s.ancientPlaceName || ''}): ${s.whatYouCanSeeToday || ''}`)
      .join(' '),
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 2200);

  const canonicalUrl = `https://www.divinepilgrim.com/saints/${encodeURIComponent(saint.id)}`;
  const descriptionText = saint.completionSummary || saint.trailSubtitle || saint.eraSpan;
  const imageUrl = saint.previewImage
    ? saint.previewImage.startsWith('http')
      ? saint.previewImage
      : `https://www.divinepilgrim.com${saint.previewImage}`
    : 'https://www.divinepilgrim.com/feature_graphic.png';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${canonicalUrl}#article`,
        headline: `${saint.saintName} — Pilgrimage Trail & Podcast`,
        description: descriptionText,
        image: imageUrl,
        url: canonicalUrl,
        mainEntityOfPage: canonicalUrl,
        about: { '@id': `${canonicalUrl}#person` },
        publisher: {
          '@type': 'Organization',
          name: 'Divine Pilgrim',
          url: 'https://www.divinepilgrim.com',
        },
      },
      {
        '@type': 'Person',
        '@id': `${canonicalUrl}#person`,
        name: saint.saintName,
        description: descriptionText,
        image: imageUrl,
        url: canonicalUrl,
      },
      {
        '@type': 'AudioObject',
        '@id': `${canonicalUrl}#audio`,
        name: `Listen: ${saint.saintName} — Claire & Andrew Podcast`,
        description: `Two-voice Catholic podcast exploring the life, feast day (${saint.feastDay}), and historical stops of ${saint.saintName}.`,
        url: canonicalUrl,
        inLanguage: 'en',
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
            name: '365 Saints Archive',
            item: 'https://www.divinepilgrim.com/saints',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: saint.saintName,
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
      <div className="mx-auto max-w-4xl">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]">
          <Link href="/" className="hover:underline">Home</Link>
          <span>/</span>
          <Link href="/saints" className="hover:underline">365 Saints Archive</Link>
          <span>/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">{saint.saintName}</span>
        </nav>

        <article className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Feast Day: {saint.feastDay}
            </span>
            <span>·</span>
            <span>{saint.eraSpan}</span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-4xl">
            {saint.saintName}
          </h1>

          {saint.trailSubtitle && (
            <p className="mt-2 text-base text-[#5e565d] dark:text-[#d5cbd3]">{saint.trailSubtitle}</p>
          )}

          {saint.previewImage && (
            <figure className="mt-5 overflow-hidden rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#efe9dc] dark:bg-[#352e3a]">
              <img
                src={saint.previewImage}
                alt={`${saint.saintName} pilgrimage illustration`}
                className="max-h-[420px] w-full object-cover"
              />
            </figure>
          )}

          {saint.completionSummary && (
            <p className="mt-5 text-base leading-relaxed text-[#342d35] dark:text-[#d5cbd3]">
              {saint.completionSummary}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/sacred-trails"
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54] dark:hover:bg-[#6a4a66]"
            >
              <Globe className="h-4 w-4" />
              <span>Walk Today’s 3D Sacred Trail</span>
            </Link>
            <Link
              href={`/ask-the-doctors?q=${encodeURIComponent(`What can we learn from ${saint.saintName}?`)}`}
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <Compass className="h-4 w-4" />
              <span>Ask the Doctors About This Tradition</span>
            </Link>
            <SavePilgrimageButton
              item={{
                kind: 'saint',
                id: saint.id,
                href: `/saints/${encodeURIComponent(saint.id)}`,
                title: saint.saintName,
                subtitle: `Feast: ${saint.feastDay} · ${saint.eraSpan}`,
              }}
            />
            <ShareSaintCardButton
              saintId={saint.id}
              saintName={saint.saintName}
              feastDay={saint.feastDay}
              eraSpan={saint.eraSpan}
              subtitle={saint.trailSubtitle}
              summary={saint.completionSummary}
              quote={firstQuote}
            />
          </div>
        </article>

        <PodcastDiscussionPlayer
          topicType="saint"
          title={saint.saintName}
          subtitle={saint.eraSpan}
          facts={facts}
          story={story}
          quote={firstQuote}
          summary={saint.completionSummary || saint.trailSubtitle}
        />

        {libraryBook && (
          <section className="mt-6 rounded-2xl border border-[#e3d4b4] dark:border-[#594934] bg-[#fbf6ea] dark:bg-[#332a24] p-5 sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#866331] dark:text-[#d3b984]">
              Sacred Audio Library · Free Public-Domain Audiobook
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da]">
                  Listen to <em>{libraryBook.title}</em>
                </h2>
                <p className="mt-1 text-xs text-[#5e565d] dark:text-[#d5cbd3]">
                  {libraryBook.chapterCount} audio chapters · {libraryBook.totalDurationLabel} · Read-along text &amp; sleep timer
                </p>
              </div>
              <Link
                href={`/library/${encodeURIComponent(libraryBook.slug)}`}
                className="inline-flex min-h-[42px] items-center rounded-xl bg-[#422d40] dark:bg-[#573c54] px-4 py-2 text-xs font-semibold text-[#f7f4ec] hover:bg-[#302430] dark:hover:bg-[#6a4a66]"
              >
                Open Listening Room →
              </Link>
            </div>
          </section>
        )}

        {saint.stops.length > 0 && (
          <section className="mt-8 space-y-5">
            <h2 className="font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
              Historical Pilgrimage Stops ({saint.stops.length})
            </h2>
            {saint.stops.map((stop) => (
              <div
                key={stop.stopNumber}
                className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
                  <span>Stop {stop.stopNumber} · {stop.eraLabel || saint.eraSpan}</span>
                  {(stop.modernPlaceName || stop.modernCountry) && (
                    <span className="inline-flex items-center gap-1 text-[#422d40] dark:text-[#e4cda0]">
                      <MapPin className="h-3.5 w-3.5" />
                      {[stop.modernPlaceName, stop.modernCountry].filter(Boolean).join(', ')}
                    </span>
                  )}
                </div>

                <h3 className="mt-1 font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da]">
                  {stop.title}
                </h3>

                {stop.image && (
                  <figure className="mt-4 overflow-hidden rounded-xl border border-[#e6decb] dark:border-[#49404a] bg-[#efe9dc] dark:bg-[#352e3a]">
                    <img
                      src={stop.image}
                      alt={stop.imageCaption || stop.title}
                      className="max-h-80 w-full object-cover"
                    />
                    {stop.imageCaption && (
                      <figcaption className="border-t border-[#e6decb] dark:border-[#49404a] px-3 py-2 text-xs text-[#6a6066] dark:text-[#bbafb8]">
                        {stop.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                )}

                {stop.whatYouCanSeeToday && (
                  <p className="mt-4 text-sm leading-relaxed text-[#342d35] dark:text-[#d5cbd3]">
                    <strong className="dark:text-[#eee6da]">What You Can See Today:</strong> {stop.whatYouCanSeeToday}
                  </p>
                )}

                {stop.didYouKnowHighlight && (
                  <div className="mt-3 rounded-xl border border-[#e3d4b4] dark:border-[#594934] bg-[#fbf6ea] dark:bg-[#332a24] p-4 text-sm leading-relaxed text-[#342d35] dark:text-[#d5cbd3]">
                    <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#866331] dark:text-[#d3b984]">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Did You Know?</span>
                    </div>
                    <p>{stop.didYouKnowHighlight}</p>
                  </div>
                )}

                {stop.saintQuote && (
                  <blockquote className="mt-3 flex items-start gap-2 border-l-2 border-[#a58b60] dark:border-[#d3b984] pl-3 font-serif text-base italic text-[#422d40] dark:text-[#e4cda0]">
                    <Quote className="mt-1 h-4 w-4 shrink-0 text-[#866c42] dark:text-[#d3b984]" />
                    <span>“{stop.saintQuote}”</span>
                  </blockquote>
                )}
              </div>
            ))}
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
              More Catholic Saints &amp; Sacred Trails
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/saints/${encodeURIComponent(r.id)}`}
                  className="rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-4 hover:border-[#866c42] dark:hover:border-[#d3b984]"
                >
                  <div className="text-xs font-semibold text-[#7c5c2e] dark:text-[#d3b984]">{r.feastDay}</div>
                  <div className="mt-1 font-serif text-lg text-[#342d35] dark:text-[#eee6da]">{r.saintName}</div>
                  <div className="mt-1 text-xs text-[#746b70] dark:text-[#bbafb8]">{r.eraSpan}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8">
          <Link
            href="/saints"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all 365 Catholic Saints</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

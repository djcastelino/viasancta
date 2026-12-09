import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Compass, Globe, MapPin, Quote, Sparkles } from 'lucide-react';
import { getSaintDetail } from '@/app/lib/catalog';
import PodcastDiscussionPlayer from '@/app/components/PodcastDiscussionPlayer';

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

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: `${saint.saintName} — Pilgrimage Trail & Podcast`,
    description: saint.completionSummary || saint.trailSubtitle || saint.eraSpan,
    image: saint.previewImage,
    url: `https://www.divinepilgrim.com/saints/${saint.id}`,
    publisher: { '@type': 'Organization', name: 'Divine Pilgrim' },
  };

  return (
    <main className="min-h-screen bg-[#f7f4ec] px-4 py-8 text-[#342d35] sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-[#746b70]">
          <Link href="/" className="hover:underline">Home</Link>
          <span>/</span>
          <Link href="/saints" className="hover:underline">365 Saints Archive</Link>
          <span>/</span>
          <span className="text-[#342d35]">{saint.saintName}</span>
        </nav>

        <article className="rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Feast Day: {saint.feastDay}
            </span>
            <span>·</span>
            <span>{saint.eraSpan}</span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] sm:text-4xl">
            {saint.saintName}
          </h1>

          {saint.trailSubtitle && (
            <p className="mt-2 text-base text-[#5e565d]">{saint.trailSubtitle}</p>
          )}

          {saint.previewImage && (
            <figure className="mt-5 overflow-hidden rounded-xl border border-[#dcd5c9] bg-[#efe9dc]">
              <img
                src={saint.previewImage}
                alt={`${saint.saintName} pilgrimage illustration`}
                className="max-h-[420px] w-full object-cover"
              />
            </figure>
          )}

          {saint.completionSummary && (
            <p className="mt-5 text-base leading-relaxed text-[#342d35]">
              {saint.completionSummary}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/sacred-trails"
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54]"
            >
              <Globe className="h-4 w-4" />
              <span>Walk Today’s 3D Sacred Trail</span>
            </Link>
            <Link
              href={`/ask-the-doctors?q=${encodeURIComponent(`What can we learn from ${saint.saintName}?`)}`}
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] bg-white px-4 py-3 text-sm font-semibold text-[#342d35] hover:bg-[#f7f4ec]"
            >
              <Compass className="h-4 w-4" />
              <span>Ask the Doctors About This Tradition</span>
            </Link>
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

        {saint.stops.length > 0 && (
          <section className="mt-8 space-y-5">
            <h2 className="font-serif text-2xl font-normal text-[#342d35]">
              Historical Pilgrimage Stops ({saint.stops.length})
            </h2>
            {saint.stops.map((stop) => (
              <div
                key={stop.stopNumber}
                className="rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e]">
                  <span>Stop {stop.stopNumber} · {stop.eraLabel || saint.eraSpan}</span>
                  {(stop.modernPlaceName || stop.modernCountry) && (
                    <span className="inline-flex items-center gap-1 text-[#422d40]">
                      <MapPin className="h-3.5 w-3.5" />
                      {[stop.modernPlaceName, stop.modernCountry].filter(Boolean).join(', ')}
                    </span>
                  )}
                </div>

                <h3 className="mt-1 font-serif text-xl font-normal text-[#342d35]">
                  {stop.title}
                </h3>

                {stop.image && (
                  <figure className="mt-4 overflow-hidden rounded-xl border border-[#e6decb] bg-[#efe9dc]">
                    <img
                      src={stop.image}
                      alt={stop.imageCaption || stop.title}
                      className="max-h-80 w-full object-cover"
                    />
                    {stop.imageCaption && (
                      <figcaption className="border-t border-[#e6decb] px-3 py-2 text-xs text-[#6a6066]">
                        {stop.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                )}

                {stop.whatYouCanSeeToday && (
                  <p className="mt-4 text-sm leading-relaxed text-[#342d35]">
                    <strong>What You Can See Today:</strong> {stop.whatYouCanSeeToday}
                  </p>
                )}

                {stop.didYouKnowHighlight && (
                  <div className="mt-3 rounded-xl border border-[#e3d4b4] bg-[#fbf6ea] p-4 text-sm leading-relaxed text-[#342d35]">
                    <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#866331]">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Did You Know?</span>
                    </div>
                    <p>{stop.didYouKnowHighlight}</p>
                  </div>
                )}

                {stop.saintQuote && (
                  <blockquote className="mt-3 flex items-start gap-2 border-l-2 border-[#a58b60] pl-3 font-serif text-base italic text-[#422d40]">
                    <Quote className="mt-1 h-4 w-4 shrink-0 text-[#866c42]" />
                    <span>“{stop.saintQuote}”</span>
                  </blockquote>
                )}
              </div>
            ))}
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-serif text-2xl font-normal text-[#342d35]">
              More Catholic Saints &amp; Sacred Trails
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/saints/${encodeURIComponent(r.id)}`}
                  className="rounded-xl border border-[#dcd5c9] bg-[#fffdf8] p-4 hover:border-[#866c42]"
                >
                  <div className="text-xs font-semibold text-[#7c5c2e]">{r.feastDay}</div>
                  <div className="mt-1 font-serif text-lg text-[#342d35]">{r.saintName}</div>
                  <div className="mt-1 text-xs text-[#746b70]">{r.eraSpan}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8">
          <Link
            href="/saints"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#422d40] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all 365 Catholic Saints</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Building2, Clock, Compass, MapPin, Palette, Sparkles } from 'lucide-react';
import { getChurchBySlugOrId } from '@/app/lib/catalog';
import { architectureHeroImage } from '@/app/lib/useDailyArchitecture';
import PodcastDiscussionPlayer from '@/app/components/PodcastDiscussionPlayer';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = getChurchBySlugOrId(id);
  if (!data) return { title: 'Church Not Found' };
  const { church } = data;
  const img = architectureHeroImage(church);
  const desc = `${church.name} in ${church.location.city}, ${church.location.country} (${church.architectureStyle}, built ${church.built}). Listen to Claire & Andrew’s podcast tour and explore history & art.`;

  return {
    title: `${church.name} — Architecture, History & Podcast`,
    description: desc.slice(0, 160),
    alternates: { canonical: `/churches/${encodeURIComponent(church.slug)}` },
    openGraph: {
      title: `${church.name} — Sacred Architecture & Podcast`,
      description: desc.slice(0, 160),
      images: img ? [{ url: img }] : undefined,
    },
  };
}

export default async function ChurchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = getChurchBySlugOrId(id);
  if (!data) notFound();

  const { church, related } = data;
  const img = architectureHeroImage(church);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: `${church.name} (${church.location.city}, ${church.location.country})`,
    description: church.history.slice(0, 220),
    image: img.startsWith('http') ? img : `https://www.divinepilgrim.com${img}`,
    url: `https://www.divinepilgrim.com/churches/${church.slug}`,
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
          <Link href="/churches" className="hover:underline">Sacred Churches</Link>
          <span>/</span>
          <span className="text-[#342d35]">{church.name}</span>
        </nav>

        <article className="rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {church.location.city}, {church.location.country}
            </span>
            <span>·</span>
            <span>{church.architectureStyle}</span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] sm:text-4xl">
            {church.name}
          </h1>

          <div className="mt-4 grid gap-3 rounded-xl border border-[#e6decb] bg-[#fbf8f1] p-4 text-xs sm:grid-cols-3">
            <div>
              <div className="font-semibold uppercase tracking-wider text-[#746b70]">Built</div>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-[#342d35]">
                <Clock className="h-3.5 w-3.5 text-[#866c42]" />
                <span>{church.built}</span>
              </div>
            </div>
            <div>
              <div className="font-semibold uppercase tracking-wider text-[#746b70]">Style</div>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-[#342d35]">
                <Building2 className="h-3.5 w-3.5 text-[#866c42]" />
                <span>{church.architectureStyle}</span>
              </div>
            </div>
            <div>
              <div className="font-semibold uppercase tracking-wider text-[#746b70]">Architects</div>
              <div className="mt-0.5 font-semibold text-[#342d35]">
                {church.architects.slice(0, 3).join(', ')}
              </div>
            </div>
          </div>

          <figure className="mt-5 overflow-hidden rounded-xl border border-[#dcd5c9] bg-[#efe9dc]">
            <img
              src={img}
              alt={`${church.name}, ${church.location.city}`}
              className="max-h-[440px] w-full object-cover"
            />
          </figure>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={`/sacred-architecture?place=${church.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54]"
            >
              <Compass className="h-4 w-4" />
              <span>Open in Sacred Architecture Tour</span>
            </Link>
            {church.googleMapsUrl && (
              <a
                href={church.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] bg-white px-4 py-3 text-sm font-semibold text-[#342d35] hover:bg-[#f7f4ec]"
              >
                <MapPin className="h-4 w-4" />
                <span>View on Map ↗</span>
              </a>
            )}
          </div>
        </article>

        <PodcastDiscussionPlayer
          topicType="architecture"
          title={church.name}
          subtitle={`${church.location.city}, ${church.location.country}`}
          facts={church.quickFacts}
          story={church.history}
          extra={church.architecture}
          summary={`${church.name} (${church.built}) — ${church.quickFacts[0] || ''}`}
        />

        <div className="mt-8 space-y-6">
          <section className="rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-normal text-[#342d35]">Sacred History</h2>
            <p className="mt-3 text-base leading-relaxed text-[#342d35]">{church.history}</p>
          </section>

          <section className="rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-normal text-[#342d35]">Architecture &amp; Design</h2>
            <p className="mt-3 text-base leading-relaxed text-[#342d35]">{church.architecture}</p>
          </section>

          {church.quickFacts.length > 0 && (
            <section className="rounded-2xl border border-[#e3d4b4] bg-[#fbf6ea] p-6 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#866331]">
                <Sparkles className="h-4 w-4" />
                <span>Did You Know? Quick Facts</span>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#342d35]">
                {church.quickFacts.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </section>
          )}

          {church.notableArt.length > 0 && (
            <section className="rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-6 shadow-sm">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-[#342d35]">
                <Palette className="h-5 w-5 text-[#866c42]" />
                <span>Notable Art &amp; Treasures</span>
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#342d35]">
                {church.notableArt.map((art, idx) => (
                  <li key={idx}>{art}</li>
                ))}
              </ul>
            </section>
          )}

          {church.visitInfo && (
            <section className="rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-6 shadow-sm">
              <h2 className="font-serif text-xl font-normal text-[#342d35]">Pilgrim Visit Notes</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5e565d]">{church.visitInfo}</p>
            </section>
          )}
        </div>

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-serif text-2xl font-normal text-[#342d35]">
              Explore More Sacred Architecture
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/churches/${encodeURIComponent(r.slug)}`}
                  className="rounded-xl border border-[#dcd5c9] bg-[#fffdf8] p-4 hover:border-[#866c42]"
                >
                  <div className="text-xs font-semibold text-[#7c5c2e]">
                    {r.location.city}, {r.location.country}
                  </div>
                  <div className="mt-1 font-serif text-lg text-[#342d35]">{r.name}</div>
                  <div className="mt-1 text-xs text-[#746b70]">{r.architectureStyle}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8">
          <Link
            href="/churches"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#422d40] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all Sacred Churches</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

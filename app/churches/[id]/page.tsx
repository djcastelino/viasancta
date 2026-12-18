import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Building2, Clock, Compass, MapPin, Palette, Sparkles } from 'lucide-react';
import { getChurchBySlugOrId } from '@/app/lib/catalog';
import { architectureHeroImage } from '@/app/lib/architectureImage';
import PodcastDiscussionPlayer from '@/app/components/PodcastDiscussionPlayer';
import SavePilgrimageButton from '@/app/components/SavePilgrimageButton';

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

  const canonicalUrl = `https://www.divinepilgrim.com/churches/${encodeURIComponent(church.slug)}`;
  const imageUrl = img.startsWith('http') ? img : `https://www.divinepilgrim.com${img}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${canonicalUrl}#article`,
        headline: `${church.name} (${church.location.city}, ${church.location.country})`,
        description: church.history.slice(0, 220),
        image: imageUrl,
        url: canonicalUrl,
        mainEntityOfPage: canonicalUrl,
        about: { '@id': `${canonicalUrl}#church` },
        publisher: {
          '@type': 'Organization',
          name: 'Divine Pilgrim',
          url: 'https://www.divinepilgrim.com',
        },
      },
      {
        '@type': 'Church',
        '@id': `${canonicalUrl}#church`,
        name: church.name,
        description: church.history.slice(0, 220),
        image: imageUrl,
        url: canonicalUrl,
        address: {
          '@type': 'PostalAddress',
          addressLocality: church.location.city,
          addressCountry: church.location.country,
        },
      },
      {
        '@type': 'AudioObject',
        '@id': `${canonicalUrl}#audio`,
        name: `Listen: ${church.name} — Claire & Andrew Architecture Tour`,
        description: `Two-voice podcast exploring the sacred history and ${church.architectureStyle} architecture of ${church.name}.`,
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
            name: 'Sacred Churches',
            item: 'https://www.divinepilgrim.com/churches',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: church.name,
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
          <Link href="/churches" className="hover:underline">Sacred Churches</Link>
          <span>/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">{church.name}</span>
        </nav>

        <article className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {church.location.city}, {church.location.country}
            </span>
            <span>·</span>
            <span>{church.architectureStyle}</span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-4xl">
            {church.name}
          </h1>

          <div className="mt-4 grid gap-3 rounded-xl border border-[#e6decb] dark:border-[#49404a] bg-[#fbf8f1] dark:bg-[#262129] p-4 text-xs sm:grid-cols-3">
            <div>
              <div className="font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">Built</div>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-[#342d35] dark:text-[#eee6da]">
                <Clock className="h-3.5 w-3.5 text-[#866c42] dark:text-[#d3b984]" />
                <span>{church.built}</span>
              </div>
            </div>
            <div>
              <div className="font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">Style</div>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-[#342d35] dark:text-[#eee6da]">
                <Building2 className="h-3.5 w-3.5 text-[#866c42] dark:text-[#d3b984]" />
                <span>{church.architectureStyle}</span>
              </div>
            </div>
            <div>
              <div className="font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">Architects</div>
              <div className="mt-0.5 font-semibold text-[#342d35] dark:text-[#eee6da]">
                {church.architects.slice(0, 3).join(', ')}
              </div>
            </div>
          </div>

          <figure className="mt-5 overflow-hidden rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#efe9dc] dark:bg-[#352e3a]">
            <img
              src={img}
              alt={`${church.name}, ${church.location.city}`}
              className="max-h-[440px] w-full object-cover"
            />
          </figure>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={`/sacred-architecture?place=${church.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54] dark:hover:bg-[#6a4a66]"
            >
              <Compass className="h-4 w-4" />
              <span>Open in Sacred Architecture Tour</span>
            </Link>
            {church.googleMapsUrl && (
              <a
                href={church.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
              >
                <MapPin className="h-4 w-4" />
                <span>View on Map ↗</span>
              </a>
            )}
            <SavePilgrimageButton
              item={{
                kind: 'church',
                id: church.slug,
                href: `/churches/${encodeURIComponent(church.slug)}`,
                title: church.name,
                subtitle: `${church.location.city}, ${church.location.country} · ${church.architectureStyle}`,
              }}
            />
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
          <section className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">Sacred History</h2>
            <p className="mt-3 text-base leading-relaxed text-[#342d35] dark:text-[#d5cbd3]">{church.history}</p>
          </section>

          <section className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">Architecture &amp; Design</h2>
            <p className="mt-3 text-base leading-relaxed text-[#342d35] dark:text-[#d5cbd3]">{church.architecture}</p>
          </section>

          {church.quickFacts.length > 0 && (
            <section className="rounded-2xl border border-[#e3d4b4] dark:border-[#594934] bg-[#fbf6ea] dark:bg-[#332a24] p-6 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#866331] dark:text-[#d3b984]">
                <Sparkles className="h-4 w-4" />
                <span>Did You Know? Quick Facts</span>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#342d35] dark:text-[#d5cbd3]">
                {church.quickFacts.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </section>
          )}

          {church.notableArt.length > 0 && (
            <section className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm">
              <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
                <Palette className="h-5 w-5 text-[#866c42] dark:text-[#d3b984]" />
                <span>Notable Art &amp; Treasures</span>
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#342d35] dark:text-[#d5cbd3]">
                {church.notableArt.map((art, idx) => (
                  <li key={idx}>{art}</li>
                ))}
              </ul>
            </section>
          )}

          {church.visitInfo && (
            <section className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm">
              <h2 className="font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da]">Pilgrim Visit Notes</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">{church.visitInfo}</p>
            </section>
          )}
        </div>

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
              Explore More Sacred Architecture
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/churches/${encodeURIComponent(r.slug)}`}
                  className="rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-4 hover:border-[#866c42] dark:hover:border-[#d3b984]"
                >
                  <div className="text-xs font-semibold text-[#7c5c2e] dark:text-[#d3b984]">
                    {r.location.city}, {r.location.country}
                  </div>
                  <div className="mt-1 font-serif text-lg text-[#342d35] dark:text-[#eee6da]">{r.name}</div>
                  <div className="mt-1 text-xs text-[#746b70] dark:text-[#bbafb8]">{r.architectureStyle}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8">
          <Link
            href="/churches"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all Sacred Churches</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

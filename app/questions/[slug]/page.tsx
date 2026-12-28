import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen, FileText, Sparkles } from 'lucide-react';
import { getDoctorQuestionBySlug } from '@/app/lib/catalog';
import { getLibraryBookByQuestionSlug } from '@/app/lib/sacredLibrary';
import PodcastDiscussionPlayer from '@/app/components/PodcastDiscussionPlayer';
import SavePilgrimageButton from '@/app/components/SavePilgrimageButton';

export const revalidate = 86400;
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = getDoctorQuestionBySlug(decodeURIComponent(slug));
  if (!data) return { title: 'Question Not Found' };
  const { item } = data;
  const desc =
    item.summary ||
    `${item.question} Grounded in primary Catholic texts from the Doctors of the Church with a 2-voice Claire & Andrew podcast.`;

  return {
    title: `${item.question} — Ask the Doctors Podcast`,
    description: desc.slice(0, 160),
    alternates: { canonical: `/questions/${encodeURIComponent(item.slug)}` },
  };
}

export default async function QuestionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = getDoctorQuestionBySlug(decodeURIComponent(slug));
  if (!data) notFound();

  const { item, related } = data;
  const libraryBook = getLibraryBookByQuestionSlug(item.slug);

  const canonicalUrl = `https://www.divinepilgrim.com/questions/${encodeURIComponent(item.slug)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer || item.summary,
            },
          },
        ],
      },
      {
        '@type': 'Article',
        '@id': `${canonicalUrl}#article`,
        headline: item.question,
        description: item.summary,
        url: canonicalUrl,
        mainEntityOfPage: canonicalUrl,
        publisher: {
          '@type': 'Organization',
          name: 'Divine Pilgrim',
          url: 'https://www.divinepilgrim.com',
        },
      },
      {
        '@type': 'AudioObject',
        '@id': `${canonicalUrl}#audio`,
        name: `Listen: ${item.question} — Claire & Andrew Podcast`,
        description: item.summary,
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
            name: 'Catholic Q&A',
            item: 'https://www.divinepilgrim.com/questions',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: item.question,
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
          <Link href="/questions" className="hover:underline">Catholic Q&amp;A</Link>
          <span>/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">{item.category}</span>
        </nav>

        <article className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm sm:p-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
            {item.category} · Verified Primary Sources ({item.sources.length})
          </div>
          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-4xl">
            {item.question}
          </h1>
          {item.summary && (
            <p className="mt-3 text-base leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
              {item.summary}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={`/ask-the-doctors?q=${encodeURIComponent(item.question)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54] dark:hover:bg-[#6a4a66]"
            >
              <Sparkles className="h-4 w-4" />
              <span>Ask Follow-Up in Ask the Doctors</span>
            </Link>
            <Link
              href="/saints"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <span>Explore 365 Saints →</span>
            </Link>
            <SavePilgrimageButton
              item={{
                kind: 'question',
                id: item.slug,
                href: `/questions/${encodeURIComponent(item.slug)}`,
                title: item.question,
                subtitle: `${item.category} · ${item.sources.length} primary sources`,
              }}
            />
          </div>
        </article>

        <PodcastDiscussionPlayer
          topicType="doctors"
          title={item.question}
          initialDialogue={item.dialogue}
          summary={item.summary}
          speakEndpoint="/api/doctors/speak"
          badgeLabel="Ask the Doctors · Claire & Andrew Podcast"
        />

        {libraryBook && (
          <section className="mt-6 rounded-2xl border border-[#e3d4b4] dark:border-[#594934] bg-[#fbf6ea] dark:bg-[#332a24] p-5 sm:p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#866331] dark:text-[#d3b984]">
              Full Classic Audiobook · Sacred Audio Library
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da]">
                  Listen to <em>{libraryBook.title}</em> by {libraryBook.author}
                </h2>
                <p className="mt-1 text-xs text-[#5e565d] dark:text-[#d5cbd3]">
                  {libraryBook.chapterCount} chapters · Read-along text, dictionary &amp; shareable quotes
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

        {item.answer && (
          <section className="mt-6 rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">Summary Synthesis</h2>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-[#342d35] dark:text-[#d5cbd3]">
              {item.answer}
            </p>
          </section>
        )}

        {item.sources.length > 0 && (
          <section className="mt-8 space-y-3">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
              <BookOpen className="h-5 w-5 text-[#866c42] dark:text-[#d3b984]" />
              <span>Verified Primary Sources ({item.sources.length})</span>
            </h2>
            {item.sources.map((src, idx) => (
              <div
                key={`${src.id}-${idx}`}
                className="rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#342d35] dark:text-[#eee6da]">
                    [{idx + 1}] {src.author} — <span className="italic">{src.workTitle}</span>
                  </div>
                  {src.pageLabel && (
                    <span className="text-xs font-semibold text-[#7c5c2e] dark:text-[#d3b984]">
                      {src.pageLabel}
                    </span>
                  )}
                </div>
                {src.heading && (
                  <div className="mt-1 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]">{src.heading}</div>
                )}
                <p className="mt-2 text-sm leading-relaxed text-[#4f474e] dark:text-[#d5cbd3]">
                  “{src.excerpt}…”
                </p>
                {src.pdfUrl && (
                  <a
                    href={src.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Open Primary PDF Passage ↗</span>
                  </a>
                )}
              </div>
            ))}
          </section>
        )}

        {item.followUps.length > 0 && (
          <section className="mt-8 rounded-2xl border border-[#e3d4b4] dark:border-[#594934] bg-[#fbf6ea] dark:bg-[#332a24] p-6">
            <h2 className="font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da]">
              Continue This Study with Claire &amp; Andrew
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.followUps.map((fq, idx) => (
                <Link
                  key={idx}
                  href={`/ask-the-doctors?q=${encodeURIComponent(fq)}`}
                  className="rounded-xl border border-[#d6c29b] dark:border-[#5e4d37] bg-white dark:bg-[#2c2630] px-4 py-2 text-sm font-medium text-[#422d40] dark:text-[#e4cda0] hover:border-[#866c42] dark:hover:border-[#d3b984]"
                >
                  {fq} →
                </Link>
              ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da]">
              More Questions for the Doctors of the Church
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/questions/${encodeURIComponent(r.slug)}`}
                  className="rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-4 hover:border-[#866c42] dark:hover:border-[#d3b984]"
                >
                  <div className="text-xs font-semibold text-[#7c5c2e] dark:text-[#d3b984]">{r.category}</div>
                  <div className="mt-1 font-serif text-lg text-[#342d35] dark:text-[#eee6da]">{r.question}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8">
          <Link
            href="/questions"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#422d40] dark:text-[#d3b984] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all Catholic Q&amp;A Podcasts</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

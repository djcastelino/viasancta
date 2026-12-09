import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen, FileText, Sparkles } from 'lucide-react';
import { getDoctorQuestionBySlug } from '@/app/lib/catalog';
import PodcastDiscussionPlayer from '@/app/components/PodcastDiscussionPlayer';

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

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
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
          <Link href="/questions" className="hover:underline">Catholic Q&amp;A</Link>
          <span>/</span>
          <span className="text-[#342d35]">{item.category}</span>
        </nav>

        <article className="rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-6 shadow-sm sm:p-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#7c5c2e]">
            {item.category} · Verified Primary Sources ({item.sources.length})
          </div>
          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] sm:text-4xl">
            {item.question}
          </h1>
          {item.summary && (
            <p className="mt-3 text-base leading-relaxed text-[#5e565d]">
              {item.summary}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={`/ask-the-doctors?q=${encodeURIComponent(item.question)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54]"
            >
              <Sparkles className="h-4 w-4" />
              <span>Ask Follow-Up in Ask the Doctors</span>
            </Link>
            <Link
              href="/saints"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] bg-white px-4 py-3 text-sm font-semibold text-[#342d35] hover:bg-[#f7f4ec]"
            >
              <span>Explore 365 Saints →</span>
            </Link>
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

        {item.answer && (
          <section className="mt-6 rounded-2xl border border-[#dcd5c9] bg-[#fffdf8] p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-normal text-[#342d35]">Summary Synthesis</h2>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-[#342d35]">
              {item.answer}
            </p>
          </section>
        )}

        {item.sources.length > 0 && (
          <section className="mt-8 space-y-3">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-normal text-[#342d35]">
              <BookOpen className="h-5 w-5 text-[#866c42]" />
              <span>Verified Primary Sources ({item.sources.length})</span>
            </h2>
            {item.sources.map((src, idx) => (
              <div
                key={`${src.id}-${idx}`}
                className="rounded-xl border border-[#dcd5c9] bg-[#fffdf8] p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#342d35]">
                    [{idx + 1}] {src.author} — <span className="italic">{src.workTitle}</span>
                  </div>
                  {src.pageLabel && (
                    <span className="text-xs font-semibold text-[#7c5c2e]">
                      {src.pageLabel}
                    </span>
                  )}
                </div>
                {src.heading && (
                  <div className="mt-1 text-xs font-medium text-[#746b70]">{src.heading}</div>
                )}
                <p className="mt-2 text-sm leading-relaxed text-[#4f474e]">
                  “{src.excerpt}…”
                </p>
                {src.pdfUrl && (
                  <a
                    href={src.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#422d40] hover:underline"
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
          <section className="mt-8 rounded-2xl border border-[#e3d4b4] bg-[#fbf6ea] p-6">
            <h2 className="font-serif text-xl font-normal text-[#342d35]">
              Continue This Study with Claire &amp; Andrew
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.followUps.map((fq, idx) => (
                <Link
                  key={idx}
                  href={`/ask-the-doctors?q=${encodeURIComponent(fq)}`}
                  className="rounded-xl border border-[#d6c29b] bg-white px-4 py-2 text-sm font-medium text-[#422d40] hover:border-[#866c42]"
                >
                  {fq} →
                </Link>
              ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-serif text-2xl font-normal text-[#342d35]">
              More Questions for the Doctors of the Church
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/questions/${encodeURIComponent(r.slug)}`}
                  className="rounded-xl border border-[#dcd5c9] bg-[#fffdf8] p-4 hover:border-[#866c42]"
                >
                  <div className="text-xs font-semibold text-[#7c5c2e]">{r.category}</div>
                  <div className="mt-1 font-serif text-lg text-[#342d35]">{r.question}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8">
          <Link
            href="/questions"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#422d40] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all Catholic Q&amp;A Podcasts</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

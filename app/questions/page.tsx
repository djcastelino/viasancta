import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, Headphones, Sparkles } from 'lucide-react';
import { getAllDoctorQuestions } from '@/app/lib/catalog';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Catholic Q&A — Answers Grounded in the Doctors of the Church',
  description:
    'Explore Catholic questions on prayer, anxiety, the Eucharist, grace, and faith—each grounded in verified primary texts from the Doctors of the Church with 2-voice Claire & Andrew podcasts.',
  alternates: { canonical: '/questions' },
};

export default function QuestionsDirectoryPage() {
  const items = getAllDoctorQuestions();

  return (
    <main className="min-h-screen bg-[#f7f4ec] dark:bg-[#231f25] px-4 py-10 text-[#342d35] dark:text-[#eee6da] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]">
          <Link href="/" className="hover:underline">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">Catholic Q&amp;A Archive</span>
        </nav>

        <header className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm sm:p-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#7c5c2e] dark:text-[#d3b984]">
            <BookOpen className="h-4 w-4" />
            <span>Primary-Source Library · 14 Doctors of the Church</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-4xl">
            Ask the Doctors — Catholic Q&amp;A Podcasts
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
            Real theological questions answered strictly from 17,782 pages of primary-source Catholic PDFs—presented as Claire &amp; Andrew 2-voice podcast discussions with exact page citations.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/ask-the-doctors"
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54] dark:hover:bg-[#6a4a66]"
            >
              <Sparkles className="h-4 w-4" />
              <span>Ask Your Own Question</span>
            </Link>
            <Link
              href="/saints"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <span>365 Saints Archive →</span>
            </Link>
          </div>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <Link
              key={item.slug}
              href={`/questions/${encodeURIComponent(item.slug)}`}
              className="group flex flex-col justify-between rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5 transition hover:border-[#866c42] dark:hover:border-[#d3b984] hover:shadow-sm"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
                  {item.category} · {item.doctorSlug.replace(/-/g, ' ')}
                </div>
                <h2 className="mt-1.5 font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da] group-hover:text-[#422d40] dark:group-hover:text-[#e4cda0]">
                  {item.question}
                </h2>
                {item.summary && (
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
                    {item.summary}
                  </p>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#422d40] dark:text-[#d3b984]">
                <span className="inline-flex items-center gap-1.5">
                  <Headphones className="h-3.5 w-3.5" />
                  {item.dialogue.length} podcast turns · {item.sources.length} citations
                </span>
                <span>Listen &amp; Read →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}

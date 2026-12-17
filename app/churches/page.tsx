import type { Metadata } from 'next';
import Link from 'next/link';
import { Building2, Compass, MapPin } from 'lucide-react';
import { getAllChurches } from '@/app/lib/catalog';
import { architectureHeroImage } from '@/app/lib/architectureImage';

export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Sacred Architecture & Historic Catholic Churches',
  description:
    'Explore 30 magnificent Catholic basilicas, cathedrals, and sanctuaries with architectural history, notable art, and 2-voice Claire & Andrew podcast discussions.',
  alternates: { canonical: '/churches' },
};

export default function ChurchesDirectoryPage() {
  const churches = getAllChurches();

  return (
    <main className="min-h-screen bg-[#f7f4ec] dark:bg-[#231f25] px-4 py-10 text-[#342d35] dark:text-[#eee6da] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs font-medium text-[#746b70] dark:text-[#bbafb8]">
          <Link href="/" className="hover:underline">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-[#342d35] dark:text-[#eee6da]">Sacred Churches</span>
        </nav>

        <header className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-6 shadow-sm sm:p-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#7c5c2e] dark:text-[#d3b984]">
            <Building2 className="h-4 w-4" />
            <span>Faith Built in Stone · {churches.length} Sacred Spaces</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-4xl">
            Sacred Architecture &amp; Basilicas
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
            Discover centuries of Catholic architecture—from St. Peter’s Basilica and Chartres Cathedral to Guadalupe and Kyoto—with history, artistic masterpieces, and 2-voice Claire &amp; Andrew podcast tours.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/sacred-architecture"
              className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-3 text-sm font-semibold text-[#f7f4ec] hover:bg-[#573c54] dark:hover:bg-[#6a4a66]"
            >
              <Compass className="h-4 w-4" />
              <span>Open Today’s Architecture of the Day</span>
            </Link>
            <Link
              href="/saints"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] px-4 py-3 text-sm font-semibold text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <span>365 Saints Archive →</span>
            </Link>
          </div>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {churches.map((church) => {
            const img = architectureHeroImage(church);
            return (
              <Link
                key={church.id}
                href={`/churches/${encodeURIComponent(church.slug)}`}
                className="group overflow-hidden rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] transition hover:border-[#866c42] dark:hover:border-[#d3b984] hover:shadow-sm"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#efe9dc] dark:bg-[#352e3a]">
                  <img
                    src={img}
                    alt={`${church.name}, ${church.location.city}`}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-1 text-xs font-semibold text-[#7c5c2e] dark:text-[#d3b984]">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{church.location.city}, {church.location.country}</span>
                  </div>
                  <h2 className="mt-1 font-serif text-lg font-normal text-[#342d35] dark:text-[#eee6da] dark:group-hover:text-[#e4cda0]">
                    {church.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#746b70] dark:text-[#bbafb8]">
                    {church.architectureStyle} · Built {church.built}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}

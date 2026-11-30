import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'The Seven Sorrows of Mary — Seven Swords Meditation',
  description: 'Contemplate the Seven Sorrows of the Blessed Virgin Mary with Scripture passages, artwork, and prayerful reflections.',
  alternates: {
    canonical: '/seven-swords',
  },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'The Armor of God — Ephesians 6 Spiritual Study',
  description: 'Meditate piece by piece on the Armor of God from Ephesians 6 with Scripture commentary and daily spiritual reflection.',
  alternates: {
    canonical: '/armor-of-god',
  },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

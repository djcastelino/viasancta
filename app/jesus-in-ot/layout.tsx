import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Jesus in the Old Testament — Daily Typology & Prophecy',
  description: 'Discover how Christ is foreshadowed across every book of the Old Testament through daily typology and Messianic prophecy studies.',
  alternates: {
    canonical: '/jesus-in-ot',
  },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

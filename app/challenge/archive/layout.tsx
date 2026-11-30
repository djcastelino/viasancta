import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Scripture Challenge Archive',
  description: 'Browse and replay past daily six-clue Scripture challenges from the Divine Pilgrim archive.',
  alternates: {
    canonical: '/challenge/archive',
  },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

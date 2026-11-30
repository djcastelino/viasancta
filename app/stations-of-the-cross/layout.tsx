import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Stations of the Cross — Guided Via Crucis',
  description: 'Walk the 14 Stations of the Cross with Scripture meditations, prayers, and reverent contemplative pacing.',
  alternates: {
    canonical: '/stations-of-the-cross',
  },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

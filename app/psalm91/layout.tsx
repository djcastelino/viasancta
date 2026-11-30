import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Psalm 91 — Shelter of the Most High',
  description: 'Pray and meditate verse by verse through Psalm 91 with sacred reflection and guided contemplation.',
  alternates: {
    canonical: '/psalm91',
  },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

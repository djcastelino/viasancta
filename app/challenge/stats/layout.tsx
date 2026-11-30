import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Scripture Challenge Stats',
  description: 'Your personal daily Scripture challenge streak and score history.',
  alternates: {
    canonical: '/challenge/stats',
  },
  robots: { index: false, follow: false },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

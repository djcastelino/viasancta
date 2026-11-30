import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Daily Six-Clue Scripture Challenge',
  description: "Test your knowledge of Scripture and sacred history with today's six-clue biblical detective challenge.",
  alternates: {
    canonical: '/challenge',
  },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

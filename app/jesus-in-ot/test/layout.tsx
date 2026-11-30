import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Jesus in the Old Testament Preview',
  description: 'Internal test view.',
  alternates: {
    canonical: '/jesus-in-ot/test',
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

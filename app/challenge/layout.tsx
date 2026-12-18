import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Daily Six-Clue Scripture Challenge",
  description:
    "Test your knowledge of Scripture and sacred history with today's free six-clue biblical detective challenge.",
  alternates: {
    canonical: "/challenge",
  },
  openGraph: {
    title: "Daily Six-Clue Scripture Challenge | Divine Pilgrim",
    description:
      "Six clues. One biblical discovery every day at local midnight—free, zero login, with local streak tracking.",
    url: "https://www.divinepilgrim.com/challenge",
  },
  twitter: {
    card: "summary_large_image",
    title: "Daily Six-Clue Scripture Challenge | Divine Pilgrim",
    description:
      "Six clues. One biblical discovery every day at local midnight.",
  },
};

const challengeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Quiz",
      "@id": "https://www.divinepilgrim.com/challenge#quiz",
      name: "Daily Six-Clue Scripture Challenge",
      description:
        "A free daily Catholic and biblical detective puzzle where players identify an Old or New Testament figure in up to six clues.",
      url: "https://www.divinepilgrim.com/challenge",
      isAccessibleForFree: true,
      educationalLevel: "General",
      inLanguage: "en",
      publisher: {
        "@type": "Organization",
        name: "Divine Pilgrim",
        url: "https://www.divinepilgrim.com",
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://www.divinepilgrim.com/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Daily Scripture Challenge",
          item: "https://www.divinepilgrim.com/challenge",
        },
      ],
    },
  ],
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(challengeJsonLd) }}
      />
      {children}
    </>
  );
}

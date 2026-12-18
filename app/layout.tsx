import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import "./pilgrim.css";
import "./scripture.css";
import "./journeys.css";
import Navigation from "./components/Navigation";
import DailyReminderWatcher from "./components/DailyReminderWatcher";
import { DarkModeProvider } from "./components/DarkModeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.divinepilgrim.com"),
  title: {
    default: "Divine Pilgrim — Catholic Sacred Pilgrimages, Saints & Doctors",
    template: "%s | Divine Pilgrim",
  },
  description:
    "Explore Eucharistic miracles, sacred architecture, saint mystery trails, Doctors of the Church, and daily Scripture study on Divine Pilgrim.",
  openGraph: {
    type: "website",
    siteName: "Divine Pilgrim",
    title: "Divine Pilgrim — Catholic Sacred Pilgrimages, Saints & Doctors",
    description:
      "Explore Eucharistic miracles, sacred architecture, saint mystery trails, Doctors of the Church, and daily Scripture study.",
    images: [
      {
        url: "/feature_graphic.png",
        width: 1024,
        height: 500,
        alt: "Divine Pilgrim — Virtual Sacred Pilgrimages",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Divine Pilgrim — Catholic Sacred Pilgrimages, Saints & Doctors",
    description:
      "Explore Eucharistic miracles, sacred architecture, saint mystery trails, Doctors of the Church, and daily Scripture study.",
    images: ["/feature_graphic.png"],
  },
  other: {
    "p:domain_verify": "bef772ff7e4a0c3f4866147b0994a4c2",
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192x192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f4ec" },
    { media: "(prefers-color-scheme: dark)", color: "#231f25" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.divinepilgrim.com/#organization",
      name: "Divine Pilgrim",
      url: "https://www.divinepilgrim.com",
      logo: {
        "@type": "ImageObject",
        url: "https://www.divinepilgrim.com/icon-512x512.png",
      },
      sameAs: [
        "https://play.google.com/store/apps/details?id=com.divinepilgrim.www.twa",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://www.divinepilgrim.com/#website",
      name: "Divine Pilgrim",
      url: "https://www.divinepilgrim.com",
      description:
        "Interactive Catholic pilgrimages, 365 Saints archive, sacred architecture, daily Scripture challenge, and Doctors of the Church study library.",
      publisher: { "@id": "https://www.divinepilgrim.com/#organization" },
      inLanguage: "en-US",
    },
    {
      "@type": "WebApplication",
      "@id": "https://www.divinepilgrim.com/#app",
      name: "Divine Pilgrim",
      url: "https://www.divinepilgrim.com",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web, Android",
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      installUrl:
        "https://play.google.com/store/apps/details?id=com.divinepilgrim.www.twa",
      description:
        "Free, zero-login Catholic daily companion for discovering 365 saints, 3D sacred trails, cathedrals, daily Scripture challenges, and primary teachings of the Doctors of the Church.",
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="alternate"
          type="text/markdown"
          title="Divine Pilgrim LLMs Directory"
          href="/llms.txt"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('darkMode')==='true')document.documentElement.classList.add('dark')}catch{}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-Y9BMLBXK0T"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-Y9BMLBXK0T');
          `}
        </Script>
        <Script
          src="/api/umami/script"
          data-host-url="/api/umami"
          data-website-id="722f5bca-d797-4466-8481-393aa336273b"
          strategy="afterInteractive"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#f7f4ec] dark:bg-[#231f25] text-[#342d35] dark:text-[#eee6da] transition-colors`}
      >
        <DarkModeProvider>
          <Navigation />
          <DailyReminderWatcher />
          {children}
        </DarkModeProvider>
      </body>
    </html>
  );
}

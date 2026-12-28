/* Existing local artwork is served as pre-optimized WebP assets. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  Cross,
  Headphones,
  Heart,
  Landmark,
  MessageCircle,
  MoveUpRight,
  Sparkles,
} from "lucide-react";
import { isSectionVisible, showPrayerSection, showTodaysPromise } from "./lib/sectionVisibility";
import { getAllDoctorQuestions, getAllSaints } from "./lib/catalog";
import { SCRIPTURE_ROTATION } from "./lib/scriptureRotation";
import TodaysPromise from "./components/TodaysPromise";
import HomeDailyHero from "./components/HomeDailyHero";
import HomeTodayStrip from "./components/HomeTodayStrip";
import ContinueListeningBar from "./components/ContinueListeningBar";
import churches from "@/public/sacred-architecture.json";

export const metadata = {
  title: {
    absolute: "Divine Pilgrim — Sacred journeys. A deeper faith.",
  },
  description:
    "Discover sacred places, reflect on Scripture, and explore the Doctors of the Church. Catholic virtual pilgrimages and daily spiritual companions.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    url: "https://www.divinepilgrim.com",
  },
};
const pilgrimages = [
  {
    href: "/tours/eucharistic-miracles",
    image: "miracles",
    label: "THE MYSTERY OF HIS PRESENCE",
    title: "Eucharistic miracles",
    text: "Encounter the stories, places, and devotion surrounding extraordinary signs of the Eucharist.",
  },
  {
    href: "/tours/marian-apparitions",
    image: "marian",
    label: "WALK WITH OUR BLESSED MOTHER",
    title: "Marian apparitions",
    text: "Journey to places of Marian devotion, where generations have come in prayer and hope.",
  },
  {
    href: "/stations-of-the-cross",
    image: "stations",
    label: "THE WAY OF LOVE",
    title: "Stations of the Cross",
    text: "Pause at each station. Walk with Christ through His Passion, one prayerful step at a time.",
  },
  {
    href: "/sacred-mountains",
    image: "beatitudes",
    label: "WHERE HEAVEN MEETS EARTH",
    title: "Sacred mountains",
    text: "From Sinai to the Mount of Beatitudes, discover the landscapes woven through Scripture.",
  },
  {
    href: "/sacred-architecture",
    image: "architecture",
    label: "FAITH, BUILT IN STONE",
    title: "Sacred architecture",
    text: "Enter magnificent churches and basilicas, shaped by centuries of faith and craftsmanship.",
  },
  {
    href: "/sacred-trails",
    image: "sacred-trails",
    label: "FOOTSTEPS OF THE SAINTS",
    title: "Sacred trails",
    text: "From birthplace to final resting place, walk in the real-world footsteps of 365 saints through an interactive 3D Earth, sacred art, and guided narration.",
  },
];
const prayers = [
  {
    href: "/pray-without-ceasing",
    image: "unceasing",
    label: "ISAIAH 43:21 · 1 THESS 5:17",
    title: "Pray Without Ceasing",
    text: "Join the 60-second spoken thanksgiving chain to Jesus Christ—proclaiming His saving Names and passing the flame.",
  },
  {
    href: "/seven-swords",
    image: "sword",
    label: "PRAY WITH PURPOSE",
    title: "Seven Striking Swords",
    text: "Scripture-inspired prayers of conversion, strength, and renewal.",
  },
  {
    href: "/armor-of-god",
    image: "armor",
    label: "EPHESIANS 6:10–18",
    title: "The Armor of God",
    text: "Clothe each day in truth, righteousness, peace, and faith.",
  },
  {
    href: "/psalm91",
    image: "psalm",
    label: "REST IN HIS SHELTER",
    title: "Psalm 91",
    text: "A quiet meditation on God’s promises of refuge and protection.",
  },
];
export default function Home() {
  const dailyChurches = churches.map(
    ({ name, location, architectureStyle, built, images }) => ({
      name,
      location,
      architectureStyle,
      built,
      images: images.slice(0, 1),
    }),
  );
  const dailySaints = getAllSaints().map(
    ({ date, id, saintName, feastDay, eraSpan }) => ({
      date,
      id,
      saintName,
      feastDay,
      eraSpan,
    }),
  );
  const dailyChallenges = SCRIPTURE_ROTATION.map(
    ({ clues, testament, difficulty }) => ({
      clue: clues[0],
      testament,
      difficulty,
    }),
  );
  const questionCount = getAllDoctorQuestions().length;
  const homeFaqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "What is Divine Pilgrim?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Divine Pilgrim is a free, zero-login Catholic spiritual and educational companion featuring a 365 Saints Archive, 3D Sacred Trails, Sacred Architecture audio tours, a Daily 6-Clue Scripture Challenge, and Ask the Doctors of the Church.",
        },
      },
      {
        "@type": "Question",
        name: "How can I explore the Catholic Saint of the Day on Divine Pilgrim?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The homepage features Today on Divine Pilgrim with the Saint of the Day synced to your local date, linking directly to that saint's historical pilgrimage stops, feast day notes, and a two-voice Claire & Andrew audio podcast.",
        },
      },
      {
        "@type": "Question",
        name: "What is the Daily Six-Clue Scripture Challenge?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Every day at local midnight, Divine Pilgrim publishes a new six-clue biblical mystery where you guess a figure from the Old or New Testament, track your local streak without signing in, and share a spoiler-free score grid.",
        },
      },
      {
        "@type": "Question",
        name: "How does Ask the Doctors of the Church verify its Catholic answers?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Ask the Doctors searches 17 pre-1929 public-domain primary works by 14 Doctors and Fathers of the Church—such as St. Augustine, St. Thomas Aquinas, St. Teresa of Avila, and St. John Chrysostom—citing primary passages directly.",
        },
      },
      {
        "@type": "Question",
        name: "Is Divine Pilgrim free and available offline or on Android?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Divine Pilgrim is 100% free with no account required, works as an offline-capable Progressive Web App in any browser, and is available on Google Play for Android devices.",
        },
      },
      {
        "@type": "Question",
        name: "Does Divine Pilgrim include free daily Catholic prayers and audio reflections?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Visitors can pray the 60-second Pray Without Ceasing thanksgiving chain, meditate on Psalm 91, The Armor of God, and Seven Striking Swords, and listen to narrated pilgrimages and two-voice Q&A discussions.",
        },
      },
    ],
  };
  const libraryItems = [
    {
      href: "/saints",
      Icon: Compass,
      eyebrow: `${dailySaints.length} SAINTS · FEAST DAYS & STOPS`,
      title: "365 Saints Archive",
      text: "Walk the cities, shrines, and lives of Catholic saints across the liturgical year—with historical stops and audio podcasts.",
      cta: "Browse all saints",
    },
    {
      href: "/churches",
      Icon: Landmark,
      eyebrow: `${dailyChurches.length} BASILICAS & SANCTUARIES`,
      title: "Sacred Churches",
      text: "Explore historic cathedrals and basilicas worldwide—from architectural styles and sacred art to guided narrations.",
      cta: "Explore churches",
    },
    {
      href: "/ask-the-doctors",
      Icon: Headphones,
      eyebrow: "14 SAINTS · 17 PUBLIC-DOMAIN WORKS",
      title: "Ask the Doctors",
      text: "Ask theological questions answered strictly from verified primary writings of Augustine, Aquinas, Teresa of Ávila, and more.",
      cta: "Ask a question",
    },
    {
      href: "/questions",
      Icon: MessageCircle,
      eyebrow: `${questionCount} CURATED PODCAST DISCUSSIONS`,
      title: "Catholic Q&A",
      text: "Listen to two-voice Claire & Andrew conversations on prayer, the Eucharist, grace, suffering, and everyday faith.",
      cta: "Read & listen",
    },
  ];

  return (
    <main className="pilgrim-home">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqJsonLd) }}
      />
      <HomeDailyHero churches={dailyChurches} />
      <div className="pilgrim-welcome">
        <Cross size={20} strokeWidth={1} />
        <p>
          Wherever you are, <em>let faith lead the way.</em>
        </p>
        <span>YOUR DAILY COMPANION IN FAITH</span>
      </div>
      {showTodaysPromise && <TodaysPromise editorial />}
      <ContinueListeningBar />
      <HomeTodayStrip
        saints={dailySaints}
        challenges={dailyChallenges}
        churches={dailyChurches}
      />
      <section
        className="pilgrim-section"
        id="tours"
        aria-labelledby="journeys-title"
      >
        <div className="pilgrim-section-top">
          <p className="pilgrim-eyebrow">01 / PLACES OF GRACE</p>
          <span>VIRTUAL PILGRIMAGES · REAL MOMENTS OF REFLECTION</span>
        </div>
        <div className="pilgrim-section-heading">
          <h2 id="journeys-title">
            Follow the footsteps.
            <br />
            <em>Feel the presence.</em>
          </h2>
          <p>
            Discover the places that have drawn hearts to God for centuries.
            Listen to their stories. Find a little space for wonder.
          </p>
        </div>
        <div className="pilgrim-journeys">
          {pilgrimages.filter(item => isSectionVisible(item.href)).map((item) => (
            <Link
              className="pilgrim-journey"
              href={item.href}
              key={item.href}
            >
              <div className="pilgrim-journey-image">
                <img
                  src={`/images/home/${item.image}.webp`}
                  alt={item.title}
                  loading="lazy"
                />
                <span className="pilgrim-image-label">
                  <Headphones size={20} /> AUDIO JOURNEY
                </span>
                <span className="pilgrim-round-arrow">
                  <ArrowUpRight size={22} />
                </span>
              </div>
              <div className="pilgrim-journey-copy">
                <p className="pilgrim-eyebrow">{item.label}</p>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section
        className="pilgrim-word"
        id="challenge"
        aria-labelledby="word-title"
      >
        <div className="pilgrim-word-intro">
          <BookOpen size={45} strokeWidth={0.8} />
          <p className="pilgrim-eyebrow">02 / GROW IN THE WORD</p>
          <h2 id="word-title">
            A little each day.
            <br />
            <em>Rooted for a lifetime.</em>
          </h2>
          <p>
            Make Scripture part of your everyday life. A question to ponder. A
            discovery to make through six clues.
          </p>
        </div>
        <div className="pilgrim-word-tools pilgrim-word-tools-single">
          <Link href="/challenge" className="pilgrim-word-card">
            <span className="pilgrim-eyebrow">
              A FRESH CHALLENGE, EVERY DAY
            </span>
            <h3>
              Daily Scripture
              <br />
              <em>Challenge</em>
            </h3>
            <p>
              Six clues. One biblical discovery. Let your knowledge grow
              alongside your faith.
            </p>
            <span className="pilgrim-card-link">
              Explore today’s challenge <ArrowUpRight size={19} />
            </span>
          </Link>
          {isSectionVisible("/memory-verses") && (
          <Link
            id="memory-verses"
            href="/memory-verses"
            className="pilgrim-word-card"
          >
            <span className="pilgrim-eyebrow">WORDS TO KEEP CLOSE</span>
            <h3>
              Scripture
              <br />
              <em>Memory Coach</em>
            </h3>
            <p>
              Learn essential verses, return to them, and let God’s Word take
              root in your heart.
            </p>
            <span className="pilgrim-card-link">
              Begin with a verse <ArrowUpRight size={19} />
            </span>
          </Link>
          )}
        </div>
      </section>
      {showPrayerSection && (
      <section
        className="pilgrim-section pilgrim-prayer"
        id="spiritual-warfare"
        aria-labelledby="prayer-title"
      >
        <div className="pilgrim-section-top">
          <p className="pilgrim-eyebrow">03 / STRENGTH FOR THE SOUL</p>
          <Heart size={22} strokeWidth={1} />
        </div>
        <div className="pilgrim-section-heading">
          <h2 id="prayer-title">
            Be still.
            <br />
            <em>Be strengthened.</em>
          </h2>
          <p>
            In moments of uncertainty, turn toward prayer. These companions
            invite you to rest in His presence and walk forward in faith.
          </p>
        </div>
        <div className="pilgrim-prayer-grid">
          {prayers.map((item) => (
            <Link
              href={item.href}
              className="pilgrim-prayer-card"
              key={item.href}
            >
              <div>
                <img
                  src={`/images/home/${item.image}.webp`}
                  alt={item.title}
                  loading="lazy"
                />
              </div>
              <p className="pilgrim-eyebrow">{item.label}</p>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <span className="pilgrim-card-link">
                Enter into prayer <ArrowUpRight size={18} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      )}
      {isSectionVisible("/biblical-timeline") && isSectionVisible("/jesus-in-ot") && (
      <section
        className="pilgrim-history"
        id="salvation-history"
        aria-labelledby="history-title"
      >
        <div>
          <p className="pilgrim-eyebrow">05 / ONE UNFOLDING STORY</p>
          <h2 id="history-title">
            Through every age,
            <br />
            <em>His love remains.</em>
          </h2>
          <p>
            Trace the story of salvation, and discover how the Old Testament
            points toward Jesus.
          </p>
        </div>
        <div className="pilgrim-history-links">
          <Link href="/biblical-timeline">
            <span>
              <BookOpen size={23} strokeWidth={1} />
              <span>
                <small>FROM CREATION TO THE CHURCH</small>
                <strong>Biblical Timeline</strong>
              </span>
            </span>
            <MoveUpRight size={23} />
          </Link>
          <Link href="/jesus-in-ot">
            <span>
              <Sparkles size={23} strokeWidth={1} />
              <span>
                <small>THE PROMISE AND THE FULFILMENT</small>
                <strong>Jesus in the Old Testament</strong>
              </span>
            </span>
            <MoveUpRight size={23} />
          </Link>
          <Link href="/ask-the-doctors">
            <span>
              <Headphones size={23} strokeWidth={1} />
              <span>
                <small>14 SAINTS · 17 PUBLIC-DOMAIN PDFS · GUIDED BY ANDREW</small>
                <strong>Ask the Doctors of the Church</strong>
              </span>
            </span>
            <MoveUpRight size={23} />
          </Link>
        </div>
      </section>
      )}
      <section
        className="pilgrim-library"
        id="library"
        aria-labelledby="library-title"
      >
        <div className="pilgrim-library-inner">
          <div className="pilgrim-section-top">
            <p className="pilgrim-eyebrow">
              {showPrayerSection ? "04" : "03"} / THE SACRED LIBRARY
            </p>
            <span>ARCHIVES · PRIMARY TEXTS · AUDIO STUDY</span>
          </div>
          <div className="pilgrim-section-heading">
            <h2 id="library-title">
              Explore deeper.
              <br />
              <em>Study at your own pace.</em>
            </h2>
            <p>
              Step beyond the daily journeys into our full library of saints,
              sacred architecture, and Doctors of the Church.
            </p>
          </div>
          <div className="pilgrim-library-grid">
            {libraryItems.map(({ href, Icon, eyebrow, title, text, cta }) => (
              <Link href={href} key={href} className="pilgrim-library-card">
                <div>
                  <div className="pilgrim-library-top">
                    <div className="pilgrim-library-meta">
                      <span
                        className="pilgrim-library-icon"
                        aria-hidden="true"
                      >
                        <Icon size={18} strokeWidth={1.3} />
                      </span>
                      <span className="pilgrim-eyebrow">{eyebrow}</span>
                    </div>
                    <ArrowUpRight
                      size={18}
                      className="pilgrim-library-arrow"
                      aria-hidden="true"
                    />
                  </div>
                  <h3>{title}</h3>
                  <p className="pilgrim-library-text">{text}</p>
                </div>
                <span className="pilgrim-library-cta">{cta}</span>
              </Link>
            ))}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="flex flex-wrap items-center justify-between gap-4 border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#231f25] px-6 py-5">
              <div>
                <p className="pilgrim-eyebrow">NEW · FREE PUBLIC-DOMAIN AUDIOBOOKS</p>
                <p className="mt-1 font-serif text-xl text-[#342d35] dark:text-[#eee6da]">
                  Sacred Audio Library — 8 complete classics
                </p>
              </div>
              <Link
                href="/library"
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#422d40] dark:bg-[#573c54] px-5 text-xs font-semibold tracking-wide text-[#f7f4ec] transition hover:bg-[#302430] dark:hover:bg-[#6a4a66]"
              >
                <span>Open Listening Room</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#231f25] px-6 py-5">
              <div>
                <p className="pilgrim-eyebrow">100% PRIVATE · PRINT-READY KEEPSAKE</p>
                <p className="mt-1 font-serif text-xl text-[#342d35] dark:text-[#eee6da]">
                  Family Feast-Day Almanac — 300 DPI poster studio
                </p>
              </div>
              <Link
                href="/almanac"
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#b69b64] bg-[#fffdf8] dark:bg-[#2c2630] px-5 text-xs font-semibold tracking-wide text-[#342d35] dark:text-[#eee6da] transition hover:bg-[#422d40] hover:border-[#422d40] hover:text-[#f7f4ec] dark:hover:bg-[#573c54] dark:hover:border-[#573c54]"
              >
                <span>Create Poster</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <footer className="pilgrim-footer">
        <div className="pilgrim-footer-main">
          <div>
            <Cross size={32} strokeWidth={1} />
            <h2>Divine Pilgrim</h2>
            <p>Sacred journeys. Everyday grace.</p>
            <a
              href="https://play.google.com/store/apps/details?id=com.divinepilgrim.www.twa"
              target="_blank"
              rel="noopener noreferrer"
              className="pilgrim-play-badge"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.34V3.154c0-.517.224-.995.61-1.34zm11.244 11.247l2.976 2.976-10.74 6.135 7.764-9.111zm3.904-2.23l2.632 1.503c.813.465.813 1.227 0 1.692l-2.632 1.503-3.28-3.349 3.28-3.349zm-4.965-.225L6.03 1.495l10.74 6.135-2.977 2.976z" />
              </svg>
              <span>
                <small>GET IT ON</small>
                <strong>Google Play</strong>
              </span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          <p>
            A quiet invitation to discover,
            <br />
            to reflect, and to draw closer to God.
          </p>
          <div>
            <Link href="/library">Sacred Audio Library</Link>
            <Link href="/almanac">Family Feast-Day Almanac</Link>
            <Link href="/saints">365 Saints Archive</Link>
            <Link href="/churches">Sacred Churches</Link>
            <Link href="/questions">Catholic Q&amp;A</Link>
            <Link href="/challenge">Daily Scripture Challenge</Link>
            <Link href="/saved">My Pilgrimage</Link>
            <Link href="/about">
              Our story <ArrowUpRight size={14} />
            </Link>
            <Link href="/privacy">Privacy</Link>
          </div>
        </div>
        <div className="pilgrim-footer-bottom">
          <span>© {new Date().getFullYear()} DIVINE PILGRIM</span>
          <span>VIRTUAL SACRED JOURNEYS & DAILY SPIRITUAL TOOLS</span>
          <a href="#pilgrim-title">BACK TO THE LIGHT ↑</a>
        </div>
      </footer>
    </main>
  );
}

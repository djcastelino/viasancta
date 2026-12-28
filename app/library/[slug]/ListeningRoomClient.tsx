'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Download,
  Headphones,
  Loader2,
  Moon,
  Pause,
  Play,
  Quote,
  RotateCcw,
  RotateCw,
  Share2,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  formatClock,
  type LibraryBook,
} from '@/app/lib/sacredLibrary';
import {
  AMBIENCE_OPTIONS,
  AmbienceEngine,
  type AmbienceMode,
} from '@/app/lib/ambienceAudio';
import {
  downloadQuotePostcard,
  shareQuotePostcard,
} from '@/app/lib/quotePostcard';
import { trackUmami } from '@/app/lib/analytics';
import {
  recordListening,
  updateListeningProgress,
} from '@/app/lib/recentListening';

interface LibraryBookmark {
  id: string;
  chapterIndex: number;
  chapterTitle: string;
  timeSec: number;
  createdAt: string;
}

interface TextChapterPayload {
  slug: string;
  chapterIndex: number;
  totalTextChapters: number;
  title: string;
  paragraphs: string[];
  sourceUrl: string;
}

interface WordDefState {
  word: string;
  loading: boolean;
  phonetic?: string;
  partOfSpeech?: string;
  definition?: string;
  example?: string;
  notFound?: boolean;
}

type SleepOption = 'off' | '15' | '30' | '60' | 'chapter';
type FontSizeOption = 'sm' | 'md' | 'lg';

const SPEEDS = [0.8, 1, 1.25, 1.5, 1.75];
const PROGRESS_KEY_PREFIX = 'divinePilgrimLibraryProgress:';
const BOOKMARKS_KEY_PREFIX = 'divinePilgrimLibraryBookmarks:';

const FONT_CLASS_MAP: Record<FontSizeOption, string> = {
  sm: 'text-[15px] leading-[1.75]',
  md: 'text-[17px] leading-[1.82]',
  lg: 'text-[20px] leading-[1.88]',
};

export default function ListeningRoomClient({
  book,
}: {
  book: LibraryBook;
}) {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(book.chapters[0]?.durationSec || 0);
  const [speed, setSpeed] = useState(1);
  const [audioError, setAudioError] = useState('');
  const [imageBroken, setImageBroken] = useState(false);

  // Sleep timer
  const [sleepOption, setSleepOption] = useState<SleepOption>('off');
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);

  // Ambience mixer (strictly Off by default)
  const [ambienceMode, setAmbienceMode] = useState<AmbienceMode>('off');
  const [ambienceVol, setAmbienceVol] = useState(0.45);

  // Bookmarks
  const [bookmarks, setBookmarks] = useState<LibraryBookmark[]>([]);

  // Mobile Listen / Read tabs
  const [mobileTab, setMobileTab] = useState<'listen' | 'read'>('listen');

  // Read-Along text & Tap-to-Define
  const [fontSize, setFontSize] = useState<FontSizeOption>('md');
  const [textPayload, setTextPayload] = useState<TextChapterPayload | null>(null);
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState('');
  const [wordDef, setWordDef] = useState<WordDefState | null>(null);
  const [selectedQuoteFeedback, setSelectedQuoteFeedback] = useState('');
  const [quoteStatus, setQuoteStatus] = useState<Record<string, 'shared' | 'downloaded'>>({});

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ambienceRef = useRef<AmbienceEngine | null>(null);
  const listeningKeyRef = useRef<string | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const textCacheRef = useRef<Map<number, TextChapterPayload>>(new Map());
  const dictCacheRef = useRef<Map<string, WordDefState>>(new Map());
  const lastSavedRef = useRef<number>(0);
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const chapter = book.chapters[chapterIndex] || book.chapters[0];

  const saveProgressLocal = useCallback(
    (idx: number, sec: number) => {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(
          `${PROGRESS_KEY_PREFIX}${book.slug}`,
          JSON.stringify({
            chapterIndex: idx,
            timeSec: Math.max(0, Math.floor(sec)),
            updatedAt: new Date().toISOString(),
          })
        );
      } catch {
        // ignore quota errors
      }
    },
    [book.slug]
  );

  // Hydrate resume progress & bookmarks from localStorage inside useEffect (zero SSR mismatch)
  useEffect(() => {
    const hydrateTimer = window.setTimeout(() => {
      try {
        const savedBm = window.localStorage.getItem(`${BOOKMARKS_KEY_PREFIX}${book.slug}`);
        if (savedBm) {
          const parsed = JSON.parse(savedBm);
          if (Array.isArray(parsed)) setBookmarks(parsed);
        }
        const savedProg = window.localStorage.getItem(`${PROGRESS_KEY_PREFIX}${book.slug}`);
        if (savedProg) {
          const prog = JSON.parse(savedProg) as { chapterIndex?: number; timeSec?: number };
          if (
            typeof prog.chapterIndex === 'number' &&
            prog.chapterIndex >= 0 &&
            prog.chapterIndex < book.chapters.length
          ) {
            setChapterIndex(prog.chapterIndex);
            if (typeof prog.timeSec === 'number' && prog.timeSec > 2) {
              pendingSeekRef.current = prog.timeSec;
              setCurrentTime(prog.timeSec);
            }
          }
        }
      } catch {
        // ignore localStorage read errors
      }
    }, 0);

    ambienceRef.current = new AmbienceEngine();
    return () => {
      window.clearTimeout(hydrateTimer);
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      ambienceRef.current?.dispose();
    };
  }, [book.slug, book.chapters.length]);

  // Apply playback rate when changed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  // Load Read-Along chapter text via cached per-chapter API route
  useEffect(() => {
    let cancelled = false;
    const cached = textCacheRef.current.get(chapterIndex);
    if (cached) {
      Promise.resolve().then(() => {
        if (cancelled) return;
        setTextPayload(cached);
        setTextError('');
        setTextLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    Promise.resolve().then(() => {
      if (cancelled) return;
      setTextLoading(true);
      setTextError('');
    });
    fetch(`/api/library/${encodeURIComponent(book.slug)}?chapter=${chapterIndex}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load text');
        return (await res.json()) as TextChapterPayload;
      })
      .then((data) => {
        if (cancelled) return;
        textCacheRef.current.set(chapterIndex, data);
        setTextPayload(data);
        setTextLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setTextError('Read-along text is temporarily unavailable for this chapter.');
        setTextLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [book.slug, chapterIndex]);

  const stopWithGentleFade = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);

    const startVol = audio.volume || 1;
    let step = 0;
    const steps = 20;
    ambienceRef.current?.fadeOutAndStop(8);

    fadeIntervalRef.current = setInterval(() => {
      step += 1;
      const ratio = Math.max(0, 1 - step / steps);
      if (audioRef.current) {
        audioRef.current.volume = startVol * ratio;
      }
      if (step >= steps) {
        if (fadeIntervalRef.current) {
          clearInterval(fadeIntervalRef.current);
          fadeIntervalRef.current = null;
        }
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.volume = startVol;
        }
        setIsPlaying(false);
        setSleepOption('off');
        setSleepRemainingSec(null);
      }
    }, 450);
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepOption === 'off' || sleepOption === 'chapter' || !isPlaying) return;
    if (sleepRemainingSec === null) return;

    const timer = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          stopWithGentleFade();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [sleepOption, isPlaying, sleepRemainingSec, stopWithGentleFade]);

  const handleSelectSleepTimer = (next: SleepOption) => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
      if (audioRef.current) audioRef.current.volume = 1;
    }
    setSleepOption(next);
    if (next === 'off' || next === 'chapter') {
      setSleepRemainingSec(null);
    } else {
      setSleepRemainingSec(Number(next) * 60);
    }
    trackUmami('sacred_audio_sleep_timer', { slug: book.slug, timer: next });
  };

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !chapter) return;
    setAudioError('');

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      saveProgressLocal(chapterIndex, audio.currentTime);
      updateListeningProgress(
        listeningKeyRef.current,
        audio.currentTime,
        audio.duration || chapter.durationSec
      );
      return;
    }

    try {
      setIsBuffering(true);
      audio.playbackRate = speed;
      await audio.play();
      setIsPlaying(true);
      setIsBuffering(false);
      trackUmami('sacred_audio_played', {
        slug: book.slug,
        chapter: chapterIndex + 1,
      });
      listeningKeyRef.current = recordListening({
        kind: 'audiobook',
        title: `${book.title} — ${chapter.title}`,
        subtitle: `${book.author} · Sacred Audio Library`,
        href: `/library/${encodeURIComponent(book.slug)}`,
        positionSec: audio.currentTime,
        durationSec: audio.duration || chapter.durationSec,
      });
    } catch {
      setIsBuffering(false);
      setAudioError('Audio stream could not start. Please tap Play again or choose another chapter.');
    }
  };

  const handleSelectChapter = (idx: number, autoPlay = true, seekTo = 0) => {
    if (idx < 0 || idx >= book.chapters.length) return;
    setAudioError('');
    pendingSeekRef.current = seekTo > 0 ? seekTo : null;
    setChapterIndex(idx);
    setCurrentTime(seekTo);
    setDuration(book.chapters[idx]?.durationSec || 0);
    saveProgressLocal(idx, seekTo);

    if (autoPlay) {
      window.setTimeout(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.playbackRate = speed;
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            trackUmami('sacred_audio_played', {
              slug: book.slug,
              chapter: idx + 1,
            });
            listeningKeyRef.current = recordListening({
              kind: 'audiobook',
              title: `${book.title} — ${book.chapters[idx].title}`,
              subtitle: `${book.author} · Sacred Audio Library`,
              href: `/library/${encodeURIComponent(book.slug)}`,
              positionSec: seekTo,
              durationSec: book.chapters[idx].durationSec,
            });
          })
          .catch(() => {
            setIsPlaying(false);
          });
      }, 120);
    } else {
      setIsPlaying(false);
    }
  };

  const handleSkip = (deltaSec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxTime = Number.isFinite(audio.duration) ? audio.duration : duration;
    const next = Math.min(Math.max(0, audio.currentTime + deltaSec), maxTime || 0);
    audio.currentTime = next;
    setCurrentTime(next);
    saveProgressLocal(chapterIndex, next);
  };

  const handleScrub = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
    saveProgressLocal(chapterIndex, value);
  };

  const handleAddBookmark = () => {
    const nextBm: LibraryBookmark = {
      id: `${Date.now()}`,
      chapterIndex,
      chapterTitle: chapter.title,
      timeSec: Math.floor(currentTime),
      createdAt: new Date().toISOString(),
    };
    const updated = [nextBm, ...bookmarks].slice(0, 20);
    setBookmarks(updated);
    try {
      window.localStorage.setItem(
        `${BOOKMARKS_KEY_PREFIX}${book.slug}`,
        JSON.stringify(updated)
      );
    } catch {
      // ignore storage errors
    }
  };

  const handleRemoveBookmark = (id: string) => {
    const updated = bookmarks.filter((b) => b.id !== id);
    setBookmarks(updated);
    try {
      window.localStorage.setItem(
        `${BOOKMARKS_KEY_PREFIX}${book.slug}`,
        JSON.stringify(updated)
      );
    } catch {
      // ignore
    }
  };

  const handleAmbienceMode = async (mode: AmbienceMode) => {
    setAmbienceMode(mode);
    await ambienceRef.current?.setMode(mode, ambienceVol);
    trackUmami('sacred_ambience_toggled', { slug: book.slug, mode });
  };

  const handleAmbienceVolume = (val: number) => {
    setAmbienceVol(val);
    ambienceRef.current?.setVolume(val);
  };

  const lookupWord = async (rawToken: string) => {
    const clean = rawToken.replace(/^[^a-zA-Z]+|[^a-zA-Z'-]+$/g, '').toLowerCase();
    if (clean.length < 2) return;

    trackUmami('sacred_word_defined', { slug: book.slug, word: clean });

    const cached = dictCacheRef.current.get(clean);
    if (cached) {
      setWordDef(cached);
      return;
    }

    setWordDef({ word: clean, loading: true });
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`
      );
      if (!res.ok) {
        const miss: WordDefState = { word: clean, loading: false, notFound: true };
        dictCacheRef.current.set(clean, miss);
        setWordDef(miss);
        return;
      }
      const data = await res.json();
      const entry = Array.isArray(data) ? data[0] : null;
      const meaning = entry?.meanings?.[0];
      const def = meaning?.definitions?.[0];
      const resolved: WordDefState = {
        word: entry?.word || clean,
        loading: false,
        phonetic: entry?.phonetic || entry?.phonetics?.find((p: { text?: string }) => p?.text)?.text,
        partOfSpeech: meaning?.partOfSpeech,
        definition: def?.definition,
        example: def?.example,
        notFound: !def?.definition,
      };
      dictCacheRef.current.set(clean, resolved);
      setWordDef(resolved);
    } catch {
      setWordDef({ word: clean, loading: false, notFound: true });
    }
  };

  const handleQuoteCard = async (
    key: string,
    quote: string,
    mode: 'share' | 'download',
    chapterHint?: string
  ) => {
    const payload = {
      slug: book.slug,
      quote,
      author: book.author,
      bookTitle: book.title,
      chapterHint,
    };
    const outcome =
      mode === 'share'
        ? await shareQuotePostcard(payload)
        : await downloadQuotePostcard(payload);
    if (outcome === 'shared' || outcome === 'downloaded') {
      setQuoteStatus((prev) => ({ ...prev, [key]: outcome }));
      window.setTimeout(() => {
        setQuoteStatus((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }, 3000);
    }
  };

  const handleMakeSelectedQuoteCard = async () => {
    const sel = typeof window !== 'undefined' ? window.getSelection()?.toString().trim() : '';
    const text = sel && sel.length >= 12 ? sel : '';
    if (!text) {
      setSelectedQuoteFeedback('Highlight a sentence in the text below first.');
      window.setTimeout(() => setSelectedQuoteFeedback(''), 3000);
      return;
    }
    setSelectedQuoteFeedback('Creating 1080×1350 quote postcard…');
    const outcome = await shareQuotePostcard({
      slug: book.slug,
      quote: text.slice(0, 320),
      author: book.author,
      bookTitle: book.title,
      chapterHint: textPayload?.title || chapter.title,
    });
    setSelectedQuoteFeedback(
      outcome === 'shared'
        ? 'Quote postcard shared.'
        : outcome === 'downloaded'
          ? 'Quote postcard PNG downloaded.'
          : ''
    );
    window.setTimeout(() => setSelectedQuoteFeedback(''), 3000);
  };

  const displayedDuration = useMemo(
    () => (Number.isFinite(duration) && duration > 0 ? duration : chapter.durationSec),
    [duration, chapter.durationSec]
  );

  return (
    <div className="mt-6">
      {/* Sacred Art & Context Header */}
      <section className="overflow-hidden rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] shadow-sm">
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="relative bg-[#efe9dc] dark:bg-[#352e3a] min-h-[240px]">
            {!imageBroken && book.artwork?.url ? (
              <img
                src={book.artwork.url}
                alt={`${book.artwork.title} by ${book.artwork.artist}`}
                onError={() => setImageBroken(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center p-6 text-center text-[#7c5c2e] dark:text-[#d3b984]">
                <BookOpen className="h-10 w-10" strokeWidth={1.1} aria-hidden="true" />
                <p className="mt-2 font-serif text-base">{book.title}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#866c42] dark:text-[#d3b984]">
                {book.author}
                {book.feastDay ? ` · Feast: ${book.feastDay}` : ''}
              </p>
              <h1 className="mt-2 font-serif text-3xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-4xl">
                {book.title}
              </h1>
              <p className="mt-2 text-xs text-[#746b70] dark:text-[#bbafb8]">
                {book.region} · {book.century} · Narrated by {book.narrator}
                {book.isSoloNarrator ? ' (Solo Edition)' : ''}
              </p>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4a4049] dark:text-[#d5cbd3]">
                {book.intro}
              </p>
            </div>

            <div className="mt-6 border-t border-[#e9e2d4] dark:border-[#49404a] pt-4 text-xs text-[#746b70] dark:text-[#bbafb8]">
              <span>
                Art: <em>{book.artwork.title}</em> — {book.artwork.artist}
                {book.artwork.date ? ` (${book.artwork.date})` : ''},{' '}
                <a
                  href={book.artwork.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[#422d40] dark:hover:text-[#e4cda0]"
                >
                  {book.artwork.museum}
                </a>{' '}
                ({book.artwork.license})
              </span>
              <span className="mx-2">·</span>
              <a
                href={book.archiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#422d40] dark:hover:text-[#e4cda0]"
              >
                Public-Domain Audio (LibriVox / Archive.org)
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Listen / Read Tabs */}
      <div
        className="mt-6 grid grid-cols-2 gap-2 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#2c2630] p-1 lg:hidden"
        role="tablist"
        aria-label="Listening room view"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'listen'}
          onClick={() => setMobileTab('listen')}
          className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
            mobileTab === 'listen'
              ? 'bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
              : 'text-[#5e565d] dark:text-[#d5cbd3]'
          }`}
        >
          <Headphones className="h-4 w-4" aria-hidden="true" />
          <span>Listen</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'read'}
          onClick={() => setMobileTab('read')}
          className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
            mobileTab === 'read'
              ? 'bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
              : 'text-[#5e565d] dark:text-[#d5cbd3]'
          }`}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Read Along</span>
        </button>
      </div>

      {/* Main Split Listening + Reading Room */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* LEFT COLUMN: Audio Player, Sleep Timer, Ambience, Bookmarks & Chapters */}
        <div
          className={`space-y-5 ${mobileTab === 'read' ? 'hidden lg:block' : 'block'}`}
        >
          <section
            aria-label="Audiobook Player"
            className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5 shadow-sm sm:p-6"
          >
            <audio
              ref={audioRef}
              src={chapter?.mp3Url}
              preload="metadata"
              onLoadedMetadata={(e) => {
                const el = e.currentTarget;
                if (Number.isFinite(el.duration) && el.duration > 0) {
                  setDuration(el.duration);
                }
                el.playbackRate = speed;
                if (pendingSeekRef.current !== null) {
                  const target = Math.min(pendingSeekRef.current, el.duration || pendingSeekRef.current);
                  el.currentTime = target;
                  setCurrentTime(target);
                  pendingSeekRef.current = null;
                }
              }}
              onTimeUpdate={(e) => {
                const el = e.currentTarget;
                setCurrentTime(el.currentTime);
                const now = Date.now();
                if (now - lastSavedRef.current > 5000) {
                  lastSavedRef.current = now;
                  saveProgressLocal(chapterIndex, el.currentTime);
                  updateListeningProgress(
                    listeningKeyRef.current,
                    el.currentTime,
                    el.duration || chapter.durationSec
                  );
                }
              }}
              onEnded={() => {
                if (sleepOption === 'chapter') {
                  setIsPlaying(false);
                  setSleepOption('off');
                  setSleepRemainingSec(null);
                  ambienceRef.current?.fadeOutAndStop(4);
                  return;
                }
                if (chapterIndex < book.chapters.length - 1) {
                  handleSelectChapter(chapterIndex + 1, true, 0);
                } else {
                  setIsPlaying(false);
                  updateListeningProgress(listeningKeyRef.current, undefined, duration);
                }
              }}
              onWaiting={() => setIsBuffering(true)}
              onCanPlay={() => setIsBuffering(false)}
              onError={() => {
                setIsBuffering(false);
                setIsPlaying(false);
                setAudioError('Could not stream this chapter right now. Please try again or pick another chapter.');
              }}
            />

            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#866c42] dark:text-[#d3b984]">
              Chapter {chapterIndex + 1} of {book.chapters.length}
            </p>
            <h2 className="mt-1 font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da]">
              {chapter?.title}
            </h2>

            {/* Scrub Bar */}
            <div className="mt-5">
              <input
                type="range"
                aria-label="Playback position"
                min={0}
                max={Math.max(1, Math.floor(displayedDuration))}
                value={Math.min(Math.floor(currentTime), Math.max(1, Math.floor(displayedDuration)))}
                onChange={(e) => handleScrub(Number(e.target.value))}
                className="w-full accent-[#422d40] dark:accent-[#d3b984] cursor-pointer"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-[#746b70] dark:text-[#bbafb8]">
                <span>{formatClock(currentTime)}</span>
                <span>{formatClock(displayedDuration)}</span>
              </div>
            </div>

            {/* Transport Controls */}
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleSkip(-15)}
                aria-label="Skip back 15 seconds"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#dcd5c9] dark:border-[#49404a] text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984] transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                aria-label={isPlaying ? 'Pause chapter' : 'Play chapter'}
                className="inline-flex h-14 min-w-[140px] items-center justify-center gap-2 rounded-full bg-[#422d40] dark:bg-[#573c54] px-6 text-sm font-semibold text-[#f7f4ec] hover:bg-[#302430] dark:hover:bg-[#6a4a66] transition cursor-pointer"
              >
                {isBuffering ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSkip(15)}
                aria-label="Skip forward 15 seconds"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#dcd5c9] dark:border-[#49404a] text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984] transition cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
              </button>
            </div>

            {audioError && (
              <p className="mt-3 rounded-lg bg-[#f9ece8] dark:bg-[#3b2926] px-3 py-2 text-xs text-[#8a3b2c] dark:text-[#f0a392]">
                {audioError}
              </p>
            )}

            {/* Speed, Sleep Timer & Bookmark */}
            <div className="mt-6 grid gap-3 border-t border-[#e9e2d4] dark:border-[#49404a] pt-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">
                  Speed
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        speed === s
                          ? 'border-[#422d40] dark:border-[#d3b984] bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
                          : 'border-[#dcd5c9] dark:border-[#49404a] text-[#4a4049] dark:text-[#d5cbd3]'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="sleep-timer-select"
                  className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]"
                >
                  <Moon className="h-3.5 w-3.5 text-[#866c42] dark:text-[#d3b984]" />
                  <span>Sleep Timer</span>
                  {sleepRemainingSec !== null && (
                    <span className="ml-auto font-mono text-[#866c42] dark:text-[#d3b984]">
                      {formatClock(sleepRemainingSec)}
                    </span>
                  )}
                </label>
                <select
                  id="sleep-timer-select"
                  value={sleepOption}
                  onChange={(e) => handleSelectSleepTimer(e.target.value as SleepOption)}
                  className="mt-1.5 w-full rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-3 py-2 text-xs text-[#342d35] dark:text-[#eee6da]"
                >
                  <option value="off">Off</option>
                  <option value="15">15 min (gentle fade-out)</option>
                  <option value="30">30 min (gentle fade-out)</option>
                  <option value="60">60 min (gentle fade-out)</option>
                  <option value="chapter">End of Chapter</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e9e2d4] dark:border-[#49404a] pt-4">
              <button
                type="button"
                onClick={handleAddBookmark}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#dcd5c9] dark:border-[#49404a] px-3 py-1.5 text-xs font-semibold text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984] transition cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5 text-[#866c42] dark:text-[#d3b984]" />
                <span>Bookmark {formatClock(currentTime)}</span>
              </button>
              <span className="text-[11px] text-[#746b70] dark:text-[#bbafb8]">
                Auto-saves your spot locally
              </span>
            </div>
          </section>

          {/* Optional Quiet Ambience Mixer */}
          <section className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#2c2630] p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#866c42] dark:text-[#d3b984]">
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quiet Ambience (Optional)</span>
              </span>
              <span className="text-[11px] text-[#746b70] dark:text-[#bbafb8]">
                Web Audio · Off by default
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {AMBIENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={ambienceMode === opt.id}
                  onClick={() => void handleAmbienceMode(opt.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    ambienceMode === opt.id
                      ? 'border-[#422d40] dark:border-[#d3b984] bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
                      : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#352e3a] text-[#4a4049] dark:text-[#d5cbd3]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {ambienceMode !== 'off' && (
              <div className="mt-3 flex items-center gap-3">
                <label htmlFor="ambience-volume" className="text-xs text-[#5e565d] dark:text-[#d5cbd3]">
                  Volume
                </label>
                <input
                  id="ambience-volume"
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={ambienceVol}
                  onChange={(e) => handleAmbienceVolume(Number(e.target.value))}
                  className="flex-1 accent-[#866c42] dark:accent-[#d3b984] cursor-pointer"
                />
              </div>
            )}
          </section>

          {/* Saved Bookmarks */}
          {bookmarks.length > 0 && (
            <section className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#866c42] dark:text-[#d3b984]">
                Your Bookmarks ({bookmarks.length})
              </h3>
              <ul className="mt-3 space-y-2">
                {bookmarks.map((bm) => (
                  <li
                    key={bm.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#e9e2d4] dark:border-[#49404a] px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectChapter(bm.chapterIndex, true, bm.timeSec)}
                      className="text-left hover:text-[#866c42] dark:hover:text-[#d3b984] cursor-pointer"
                    >
                      <strong className="font-mono">{formatClock(bm.timeSec)}</strong>{' '}
                      · Ch. {bm.chapterIndex + 1} ({bm.chapterTitle})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveBookmark(bm.id)}
                      aria-label="Delete bookmark"
                      className="text-[#746b70] hover:text-[#8a3b2c] dark:hover:text-[#f0a392] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Chapter List */}
          <section className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5">
            <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#866c42] dark:text-[#d3b984]">
              Chapters ({book.chapters.length})
            </h3>
            <ul className="mt-3 max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
              {book.chapters.map((ch) => {
                const active = ch.index === chapterIndex;
                return (
                  <li key={ch.index}>
                    <button
                      type="button"
                      onClick={() => handleSelectChapter(ch.index, true, 0)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-xs transition cursor-pointer ${
                        active
                          ? 'border-[#422d40] dark:border-[#d3b984] bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
                          : 'border-transparent hover:border-[#dcd5c9] dark:hover:border-[#49404a] hover:bg-[#fbf9f2] dark:hover:bg-[#352e3a] text-[#342d35] dark:text-[#eee6da]'
                      }`}
                    >
                      <span className="truncate">
                        <span className={`mr-2 font-mono ${active ? 'text-[#d8bf86]' : 'text-[#746b70] dark:text-[#bbafb8]'}`}>
                          {ch.index + 1}.
                        </span>
                        {ch.title}
                      </span>
                      <span className={`shrink-0 font-mono text-[11px] ${active ? 'text-[#d8bf86]' : 'text-[#746b70] dark:text-[#bbafb8]'}`}>
                        {ch.durationLabel}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* RIGHT COLUMN: Read-Along Text + Tap-to-Define */}
        <section
          aria-label="Read-along text"
          className={`flex flex-col rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5 shadow-sm sm:p-6 ${
            mobileTab === 'listen' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9e2d4] dark:border-[#49404a] pb-3.5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#866c42] dark:text-[#d3b984]">
                Read Along · Tap any word to define
              </p>
              <h3 className="mt-1 font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da]">
                {textPayload?.title || chapter.title}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#dcd5c9] dark:border-[#49404a] p-0.5">
                {(['sm', 'md', 'lg'] as FontSizeOption[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    aria-label={`Font size ${sz}`}
                    aria-pressed={fontSize === sz}
                    onClick={() => setFontSize(sz)}
                    className={`rounded px-2 py-1 text-xs font-semibold cursor-pointer ${
                      fontSize === sz
                        ? 'bg-[#422d40] dark:bg-[#573c54] text-[#f7f4ec]'
                        : 'text-[#5e565d] dark:text-[#d5cbd3]'
                    }`}
                  >
                    {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void handleMakeSelectedQuoteCard()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#b69b64] px-2.5 py-1.5 text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:bg-[#fbf6ea] dark:hover:bg-[#352e3a] cursor-pointer"
              >
                <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Card from selection</span>
              </button>
            </div>
          </div>

          {selectedQuoteFeedback && (
            <p className="mt-3 rounded-lg bg-[#fbf6ea] dark:bg-[#352e3a] px-3 py-2 text-xs text-[#7c5c2e] dark:text-[#d3b984]">
              {selectedQuoteFeedback}
            </p>
          )}

          {/* Quiet Tap-to-Define Popover */}
          {wordDef && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-[#d8bf86] dark:border-[#7c6642] bg-[#fbf9f2] dark:bg-[#231f25] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-serif text-lg text-[#342d35] dark:text-[#eee6da]">
                    {wordDef.word}
                  </span>
                  {wordDef.phonetic && (
                    <span className="ml-2 font-mono text-xs text-[#746b70] dark:text-[#bbafb8]">
                      {wordDef.phonetic}
                    </span>
                  )}
                  {wordDef.partOfSpeech && (
                    <span className="ml-2 rounded bg-[#efe9dc] dark:bg-[#352e3a] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#866c42] dark:text-[#d3b984]">
                      {wordDef.partOfSpeech}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Close definition"
                  onClick={() => setWordDef(null)}
                  className="text-[#746b70] hover:text-[#342d35] dark:hover:text-[#eee6da] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {wordDef.loading ? (
                <p className="mt-1.5 text-xs text-[#746b70] dark:text-[#bbafb8]">
                  Looking up definition…
                </p>
              ) : wordDef.notFound ? (
                <p className="mt-1.5 text-xs text-[#746b70] dark:text-[#bbafb8]">
                  No dictionary entry found — this may be a proper name, Latin term, or archaic spelling.
                </p>
              ) : (
                <>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4a4049] dark:text-[#d5cbd3]">
                    {wordDef.definition}
                  </p>
                  {wordDef.example && (
                    <p className="mt-1 text-xs italic text-[#746b70] dark:text-[#bbafb8]">
                      “{wordDef.example}”
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          <div className="mt-5 max-h-[680px] overflow-y-auto pr-2 font-serif text-[#342d35] dark:text-[#eee6da]">
            {textLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-[#746b70] dark:text-[#bbafb8]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Opening cleaned chapter text…</span>
              </div>
            ) : textError ? (
              <p className="py-6 text-sm text-[#746b70] dark:text-[#bbafb8]">{textError}</p>
            ) : (
              <div className={`space-y-4 ${FONT_CLASS_MAP[fontSize]}`}>
                {(textPayload?.paragraphs || []).map((para, pIdx) => (
                  <p key={pIdx} className="group">
                    {para.split(/(\s+)/).map((tok, tIdx) => {
                      if (/^\s+$/.test(tok)) return tok;
                      return (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => void lookupWord(tok)}
                          className="inline border-0 bg-transparent p-0 font-inherit text-inherit underline-offset-4 hover:underline hover:decoration-[#d8bf86] cursor-pointer text-left"
                        >
                          {tok}
                        </button>
                      );
                    })}
                  </p>
                ))}
              </div>
            )}
          </div>
          {textPayload?.sourceUrl && (
            <p className="mt-4 border-t border-[#e9e2d4] dark:border-[#49404a] pt-3 text-[11px] text-[#746b70] dark:text-[#bbafb8]">
              Public-domain text source:{' '}
              <a
                href={textPayload.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#422d40] dark:hover:text-[#e4cda0]"
              >
                Project Gutenberg
              </a>
            </p>
          )}
        </section>
      </div>

      {/* Curated Notable Passages / 1-Click Shareable Quote Postcards */}
      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#866c42] dark:text-[#d3b984]">
              Notable Passages
            </p>
            <h2 className="mt-1 font-serif text-2xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-3xl">
              Shareable Quote Postcards
            </h2>
          </div>
          <span className="text-xs text-[#746b70] dark:text-[#bbafb8]">
            1080 × 1350 PNG · Generated locally in your browser
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {book.quotes.map((q, idx) => {
            const key = `${book.slug}-q-${idx}`;
            const status = quoteStatus[key];
            return (
              <article
                key={key}
                className="flex flex-col justify-between rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5"
              >
                <div>
                  <Quote className="h-4 w-4 text-[#d8bf86]" aria-hidden="true" />
                  <blockquote className="mt-2 font-serif text-lg italic leading-relaxed text-[#342d35] dark:text-[#eee6da]">
                    “{q.text}”
                  </blockquote>
                  <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-[#866c42] dark:text-[#d3b984]">
                    {q.chapterHint}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#e9e2d4] dark:border-[#49404a] pt-3">
                  <button
                    type="button"
                    onClick={() => void handleQuoteCard(key, q.text, 'share', q.chapterHint)}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#422d40] dark:bg-[#573c54] px-3 py-1.5 text-xs font-semibold text-[#f7f4ec] hover:bg-[#302430] dark:hover:bg-[#6a4a66] transition cursor-pointer"
                  >
                    {status === 'shared' || status === 'downloaded' ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {status === 'shared'
                        ? 'Shared'
                        : status === 'downloaded'
                          ? 'Saved PNG'
                          : 'Share Quote Card'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuoteCard(key, q.text, 'download', q.chapterHint)}
                    aria-label={`Download PNG quote card: ${q.chapterHint}`}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-[#dcd5c9] dark:border-[#49404a] px-3 py-1.5 text-xs font-semibold text-[#342d35] dark:text-[#eee6da] hover:border-[#866c42] dark:hover:border-[#d3b984] transition cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

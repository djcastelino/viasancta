'use client';

import React, { useEffect, useRef, useState } from 'react';
import { recordListening } from '@/app/lib/recentListening';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cross,
  FileText,
  Info,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface DoctorInfo {
  slug: string;
  name: string;
  title: string;
  era: string;
  tier: string;
  bio: string;
  workCount: number;
  pdfPages: number;
  passages: number;
}

interface WorkInfo {
  slug: string;
  doctor_slug: string;
  author: string;
  title: string;
  edition: string;
  pdf_filename: string;
  total_pages: number;
  passage_count: number;
}

interface CatalogStats {
  doctorCount: number;
  workCount: number;
  pdfCount: number;
  totalPdfPages: number;
  totalPassages: number;
}

interface RetrievedSource {
  id: number;
  workSlug: string;
  doctorSlug: string;
  seq: number;
  author: string;
  workTitle: string;
  edition: string;
  pdfFilename: string;
  heading: string;
  pdfPageStart: number;
  pdfPageEnd: number;
  pageLabel: string;
  excerpt: string;
}

interface DialogueTurn {
  speaker: 'Claire' | 'Andrew';
  text: string;
}

interface AskResponse {
  question: string;
  doctor: string;
  mode?: 'dialogue' | 'essay';
  summary?: string;
  answer: string;
  dialogue?: DialogueTurn[];
  followUps?: string[];
  spokenText: string;
  scriptureRefs: string[];
  sources: RetrievedSource[];
  abstained: boolean;
}

type ResearchStage = 'idle' | 'searching' | 'analyzing' | 'voicing';

const QUICK_TOPICS = [
  'Eucharist',
  'Fear of God',
  'Grace',
  'Confession',
  'Purgatory',
  'Suffering',
  'Humility',
  'Prayer',
  'Mercy',
  'Trinity',
];

const VISIBLE_STARTER_COUNT = 3;

const STARTER_QUESTIONS = [
  'What do the Doctors teach about the Eucharist and the Real Presence?',
  'What do St. Augustine and St. Thomas Aquinas teach about grace and free will?',
  'How do St. Teresa of Ávila and St. John of the Cross explain dry prayer?',
  'What did St. Ignatius of Antioch and St. Irenaeus write about the Church and Apostolic Tradition?',
  'How does St. Francis de Sales teach holiness in everyday lay life?',
  'What does St. Thérèse of Lisieux teach about humility and childlike trust?',
];

export default function AskDoctorsClient() {
  const [doctors, setDoctors] = useState<DoctorInfo[]>([]);
  const [works, setWorks] = useState<WorkInfo[]>([]);
  const [stats, setStats] = useState<CatalogStats>({
    doctorCount: 14,
    workCount: 18,
    pdfCount: 17,
    totalPdfPages: 17782,
    totalPassages: 14945,
  });

  const [selectedDoctor, setSelectedDoctor] = useState<string>('all');
  const [question, setQuestion] = useState<string>('');
  const [askMode, setAskMode] = useState<'dialogue' | 'essay'>('dialogue');
  const [followUpInput, setFollowUpInput] = useState<string>('');
  const [historyLog, setHistoryLog] = useState<Array<{ question: string; summary?: string }>>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [stage, setStage] = useState<ResearchStage>('idle');
  const [livePassages, setLivePassages] = useState<RetrievedSource[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [result, setResult] = useState<AskResponse | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<number, boolean>>({});
  const [highlightedSourceIdx, setHighlightedSourceIdx] = useState<number | null>(null);
  const [showBibliography, setShowBibliography] = useState<boolean>(false);
  const [showMoreIdeas, setShowMoreIdeas] = useState<boolean>(false);
  const [showDoctorPicker, setShowDoctorPicker] = useState<boolean>(false);

  // Andrew voice playback state (ON by default so Andrew speaks his analysis aloud)
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [audioLoading, setAudioLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const requestIdRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const qParam = new URLSearchParams(window.location.search).get('q');
      if (qParam && qParam.trim()) {
        setQuestion(qParam.trim());
      }
    }
    fetch('/api/doctors/catalog')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.doctors)) setDoctors(data.doctors);
        if (Array.isArray(data.works)) setWorks(data.works);
        if (data.stats) setStats(data.stats);
      })
      .catch(() => {});

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioLoading(false);
  }

  function unlockSafariAudio() {
    // Synchronously unlock shared Audio element inside the user tap gesture for iPhone/Safari
    const audio = audioRef.current || new Audio();
    audioRef.current = audio;
    audio.preload = 'auto';
    audio.volume = 0.95;
    try {
      audio.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audio.pause();
        }).catch(() => {});
      }
    } catch {
      // Ignore silent unlock failure
    }
  }

  async function playPodcastAudio(
    spokenText: string,
    dialogue?: DialogueTurn[],
    reqId?: number,
    isAuto = false,
    topicTitle?: string
  ) {
    const hasDialogue = Array.isArray(dialogue) && dialogue.length > 0;
    if (!spokenText && !hasDialogue) return;
    setAudioLoading(true);
    setAutoplayBlocked(false);

    const audio = audioRef.current || new Audio();
    audioRef.current = audio;
    audio.preload = 'auto';
    audio.volume = 0.95;

    try {
      const res = await fetch('/api/doctors/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          hasDialogue
            ? { dialogue, text: spokenText }
            : { text: spokenText }
        ),
      });
      if (reqId !== undefined && reqId !== requestIdRef.current) return;
      if (!res.ok) {
        if (!isAuto) {
          setErrorMsg('Podcast narration is momentarily busy. Please try again.');
        }
        return;
      }

      const blob = await res.blob();
      if (reqId !== undefined && reqId !== requestIdRef.current) return;
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      audio.src = url;
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => setIsPlaying(false);
      await audio.play();
      recordListening({
        kind: 'doctors',
        title: topicTitle || result?.question || question || 'Ask the Doctors',
        subtitle: 'Ask the Doctors · 2-Voice Podcast',
        href: '/ask-the-doctors',
        durationSec: audio.duration,
      });
      setIsPlaying(true);
    } catch {
      if (isAuto) {
        setAutoplayBlocked(true);
      } else {
        setErrorMsg('Could not play podcast audio on this device.');
      }
    } finally {
      if (reqId === undefined || reqId === requestIdRef.current) {
        setAudioLoading(false);
      }
    }
  }

  async function handleAsk(customQuestion?: string, isFollowUp = false) {
    const q = (customQuestion ?? question).trim();
    if (!q || loading) return;
    if (customQuestion && !isFollowUp) setQuestion(customQuestion);
    if (isFollowUp) setFollowUpInput('');

    const myReqId = ++requestIdRef.current;
    stopAudio();
    if (autoSpeak) {
      unlockSafariAudio();
    }
    setLoading(true);
    setStage('searching');
    setLivePassages([]);
    const prevHistory = isFollowUp ? historyLog.slice(-3) : [];
    if (!isFollowUp) {
      setHistoryLog([]);
    }
    setResult(null);
    setErrorMsg('');
    setAutoplayBlocked(false);
    setHighlightedSourceIdx(null);

    try {
      try {
        const retRes = await fetch(
          `/api/doctors/retrieve?q=${encodeURIComponent(q)}&doctor=${encodeURIComponent(selectedDoctor)}`
        );
        if (retRes.ok) {
          const retData = await retRes.json();
          if (myReqId !== requestIdRef.current) return;
          if (Array.isArray(retData.passages)) {
            setLivePassages(retData.passages);
          }
        }
      } catch {
        // Authoritative retrieval happens in /api/doctors/ask
      }

      if (myReqId !== requestIdRef.current) return;
      setStage('analyzing');

      const res = await fetch('/api/doctors/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          doctor: selectedDoctor,
          mode: askMode,
          history: prevHistory,
        }),
      });
      const data: AskResponse & { error?: string } = await res.json();
      if (myReqId !== requestIdRef.current) return;
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to reach the study hosts right now. Please try again.');
        return;
      }

      setResult(data);
      setHistoryLog([...prevHistory, { question: q, summary: data.summary || '' }].slice(-3));
      const initExp: Record<number, boolean> = {};
      if (Array.isArray(data.sources)) {
        data.sources.slice(0, 2).forEach((s: RetrievedSource) => {
          initExp[s.id] = true;
        });
      }
      setExpandedSources(initExp);
      setLoading(false);
      setStage('idle');

      if (autoSpeak && (data.spokenText || (data.dialogue && data.dialogue.length > 0))) {
        void playPodcastAudio(data.spokenText, data.dialogue, myReqId, true, data.question || q);
      }
    } catch {
      if (myReqId === requestIdRef.current) {
        setErrorMsg('Connection interrupted. Please try asking again.');
      }
    } finally {
      if (myReqId === requestIdRef.current) {
        setLoading(false);
        setStage('idle');
      }
    }
  }

  async function handleListenPodcast() {
    if (!result?.spokenText && !result?.dialogue?.length) return;
    if (isPlaying) {
      stopAudio();
      return;
    }
    setErrorMsg('');
    unlockSafariAudio();
    await playPodcastAudio(result.spokenText, result.dialogue, requestIdRef.current, false, result.question);
  }

  function jumpToSource(numIndex: number) {
    if (!result || !result.sources[numIndex - 1]) return;
    const src = result.sources[numIndex - 1];
    setExpandedSources((prev) => ({ ...prev, [src.id]: true }));
    setHighlightedSourceIdx(numIndex);
    const el = document.getElementById(`doctor-source-${numIndex}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function renderProseWithCitations(text: string) {
    const paragraphs = text.split(/\n\n+/).filter((p) => p.trim());
    return paragraphs.map((para, pIdx) => {
      const tokens = para.split(/(\[\d+\]|\*\*[^*]+\*\*|\*[^*]+\*)/g);
      return (
        <p
          key={pIdx}
          className="mb-4 last:mb-0 text-[18px] leading-[1.78] text-[#342d35] dark:text-[#eee6da] font-serif"
        >
          {tokens.map((tok, tIdx) => {
            const mCite = tok.match(/^\[(\d+)\]$/);
            if (mCite) {
              const num = Number(mCite[1]);
              return (
                <button
                  key={tIdx}
                  type="button"
                  onClick={() => jumpToSource(num)}
                  title={`Verify verbatim PDF excerpt [${num}]`}
                  className="mx-0.5 inline-flex items-center justify-center rounded border border-[#d8c9a6] dark:border-[#5e4d37] bg-[#f1e9d6] dark:bg-[#332a24] px-1.5 py-0.5 align-baseline font-sans text-[11px] font-bold text-[#422d40] dark:text-[#d3b984] hover:bg-[#422d40] dark:hover:bg-[#573c54] hover:text-white transition-colors cursor-pointer"
                >
                  {num}
                </button>
              );
            }
            const mBold = tok.match(/^\*\*([^*]+)\*\*$/);
            if (mBold) {
              return (
                <strong key={tIdx} className="font-semibold text-[#2a232b] dark:text-[#fff9ef]">
                  {mBold[1]}
                </strong>
              );
            }
            const mItal = tok.match(/^\*([^*]+)\*$/);
            if (mItal) {
              return (
                <em key={tIdx} className="italic text-[#3B332A] dark:text-[#e4cda0]">
                  {mItal[1]}
                </em>
              );
            }
            return <React.Fragment key={tIdx}>{tok}</React.Fragment>;
          })}
        </p>
      );
    });
  }

  const mag7 = doctors.filter((d) => d.tier === 'Magnificent 7');
  const earlyAndMystics = doctors.filter((d) => d.tier !== 'Magnificent 7');
  const activeDoctorObj = doctors.find((d) => d.slug === selectedDoctor);

  // Deduplicated list of works Andrew opened during live research
  const liveUniquePdfs = Array.from(
    new Map(livePassages.map((p) => [`${p.pdfFilename}-${p.pageLabel}`, p])).values()
  );

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6">
      {/* HERO HEADER */}
      <section className="pt-8 pb-6 text-center border-b border-[#dcd5c9] dark:border-[#49404a]">
        <div className="inline-flex items-center gap-2 pilgrim-eyebrow text-[#866c42] dark:text-[#d3b984]">
          <Cross className="h-3.5 w-3.5 text-[#866c42] dark:text-[#d3b984]" strokeWidth={1.2} />
          <span>
            {stats.pdfCount} Public-Domain Works · {stats.doctorCount} Saints &amp; Doctors
          </span>
        </div>
        <h1 className="mt-4 font-serif text-4xl sm:text-6xl font-normal tracking-[-0.03em] leading-[1.05] text-[#342d35] dark:text-[#eee6da]">
          Ask the Doctors <em className="text-[#9d7d43] dark:text-[#e4cda0]">of the Church</em>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[#746b70] dark:text-[#bbafb8]">
          Hosted as a warm two-voice podcast by <span className="text-[#422d40] dark:text-[#d3b984] font-semibold">Claire &amp; Andrew</span> — who open, discuss, and cite
          directly from {stats.totalPdfPages.toLocaleString()} pages of pre-1929 public-domain writings by St. Augustine,
          St. Thomas Aquinas, St. Jerome, St. John Chrysostom, St. Francis de Sales, St. Teresa of Ávila,
          St. Thérèse of Lisieux, St. Ignatius of Antioch, St. Irenaeus, and more.
        </p>
      </section>

      {/* COUNCIL / SAINT SELECTOR */}
      <section className="mt-6 rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#2c2630] p-4 sm:p-6 shadow-[0_14px_36px_rgba(34,30,26,0.06)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.35)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <span className="pilgrim-eyebrow text-[#866c42] dark:text-[#d3b984]">
            Who would you like to ask?
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#f3eee3] dark:bg-[#231f25] p-0.5">
              <button
                type="button"
                onClick={() => setAskMode('dialogue')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  askMode === 'dialogue'
                    ? 'bg-[#422d40] dark:bg-[#573c54] text-white shadow-sm'
                    : 'text-[#746b70] dark:text-[#bbafb8] hover:text-[#342d35] dark:hover:text-[#eee6da]'
                }`}
              >
                Podcast (2 Voices)
              </button>
              <button
                type="button"
                onClick={() => setAskMode('essay')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  askMode === 'essay'
                    ? 'bg-[#422d40] dark:bg-[#573c54] text-white shadow-sm'
                    : 'text-[#746b70] dark:text-[#bbafb8] hover:text-[#342d35] dark:hover:text-[#eee6da]'
                }`}
              >
                Solo Essay
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !autoSpeak;
                setAutoSpeak(next);
                if (!next) stopAudio();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border ${
                autoSpeak
                  ? 'border-[#d8c9a6] dark:border-[#5e4d37] bg-[#f1e9d6] dark:bg-[#332a24] text-[#422d40] dark:text-[#d3b984]'
                  : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#f3eee3] dark:bg-[#352e3a] text-[#746b70] dark:text-[#bbafb8]'
              }`}
              title="Toggle whether Andrew automatically speaks his analysis aloud"
            >
              {autoSpeak ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#422d40] dark:text-[#d3b984]" />
                  <span>Podcast Voice: On</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  <span>Podcast Voice: Off</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowDoctorPicker((v) => !v)}
              aria-expanded={showDoctorPicker}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer border ${
                showDoctorPicker || selectedDoctor !== 'all'
                  ? 'border-[#422d40] dark:border-[#6a4a66] bg-[#422d40] dark:bg-[#573c54] text-white shadow-sm'
                  : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#f3eee3] dark:bg-[#352e3a] text-[#5a4e57] dark:text-[#d5cbd3] hover:border-[#422d40]/60 dark:hover:border-[#d3b984] hover:text-[#342d35] dark:hover:text-[#eee6da]'
              }`}
            >
              <span>
                {activeDoctorObj ? activeDoctorObj.name : `All ${stats.doctorCount} Saints`}
              </span>
              {showDoctorPicker ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* COLLAPSIBLE SAINT / DOCTOR PICKER */}
        {showDoctorPicker && (mag7.length > 0 || earlyAndMystics.length > 0) && (
          <div className="mb-4 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#f3eee3] dark:bg-[#231f25] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDoctor('all');
                  setShowDoctorPicker(false);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer border ${
                  selectedDoctor === 'all'
                    ? 'border-[#422d40] dark:border-[#6a4a66] bg-[#422d40] dark:bg-[#573c54] text-white shadow-xs'
                    : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] text-[#342d35] dark:text-[#eee6da] hover:border-[#422d40]/60 dark:hover:border-[#d3b984]'
                }`}
              >
                All {stats.doctorCount} Saints (Recommended)
              </button>
            </div>

            {mag7.length > 0 && (
              <div>
                <div className="pilgrim-eyebrow text-[#8a8085] dark:text-[#bbafb8] mb-1.5">
                  The Magnificent 7 Doctors
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {mag7.map((d) => (
                    <button
                      key={d.slug}
                      type="button"
                      onClick={() => {
                        setSelectedDoctor(d.slug);
                        setShowDoctorPicker(false);
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer border ${
                        selectedDoctor === d.slug
                          ? 'border-[#422d40] dark:border-[#6a4a66] bg-[#422d40] dark:bg-[#573c54] text-white shadow-xs'
                          : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] text-[#342d35] dark:text-[#eee6da] hover:border-[#422d40]/60 dark:hover:border-[#d3b984] hover:bg-[#f1e9d6] dark:hover:bg-[#3e3644]'
                      }`}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {earlyAndMystics.length > 0 && (
              <div>
                <div className="pilgrim-eyebrow text-[#8a8085] dark:text-[#bbafb8] mb-1.5">
                  Early Church Fathers &amp; Spiritual Masters
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {earlyAndMystics.map((d) => (
                    <button
                      key={d.slug}
                      type="button"
                      onClick={() => {
                        setSelectedDoctor(d.slug);
                        setShowDoctorPicker(false);
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer border ${
                        selectedDoctor === d.slug
                          ? 'border-[#422d40] dark:border-[#6a4a66] bg-[#422d40] dark:bg-[#573c54] text-white shadow-xs'
                          : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] text-[#342d35] dark:text-[#eee6da] hover:border-[#422d40]/60 dark:hover:border-[#d3b984] hover:bg-[#f1e9d6] dark:hover:bg-[#3e3644]'
                      }`}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeDoctorObj && (
          <div className="mt-3.5 rounded-xl border border-[#d8c9a6] dark:border-[#5e4d37] bg-[#f1e9d6] dark:bg-[#332a24] px-4 py-3 text-xs text-[#342d35] dark:text-[#eee6da]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-bold text-[#342d35] dark:text-[#eee6da]">{activeDoctorObj.name}</span>{' '}
                <span className="text-[#422d40] dark:text-[#d3b984] font-medium">
                  ({activeDoctorObj.title} · {activeDoctorObj.era})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoctor('all')}
                className="text-xs font-semibold text-[#866c42] dark:text-[#d3b984] hover:underline cursor-pointer"
              >
                Reset to all
              </button>
            </div>
            <p className="mt-1 text-[#5a4e57] dark:text-[#d5cbd3] leading-relaxed">{activeDoctorObj.bio}</p>
          </div>
        )}

        {/* QUESTION FORM */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="mt-4 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a8085] dark:text-[#bbafb8]" />
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={400}
              placeholder={
                activeDoctorObj
                  ? `Type a topic (e.g. Fear of God, Grace) or ask ${activeDoctorObj.name}...`
                  : 'Type 1–2 words (e.g. Eucharist, Fear of God, Grace) or ask a question...'
              }
              className="w-full rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#f3eee3] dark:bg-[#231f25] py-3 pl-10 pr-4 text-sm sm:text-base text-[#342d35] dark:text-[#eee6da] placeholder-[#8a8085] dark:placeholder-[#bbafb8] focus:border-[#422d40] dark:focus:border-[#d3b984] focus:bg-[#fbf9f2] dark:focus:bg-[#262129] focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#302430] dark:hover:bg-[#6a4a66] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{stage === 'searching' ? 'Opening PDFs…' : 'Andrew Analyzing…'}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Ask Andrew</span>
              </>
            )}
          </button>
        </form>

        {/* 3 SAMPLE QUESTIONS + EXPANDABLE TOPICS & EXTRA QUESTIONS */}
        <div className="mt-4">
          <div className="pilgrim-eyebrow text-[#8a8085] dark:text-[#bbafb8] mb-2">
            Try a sample question
          </div>
          <div className="flex flex-col gap-1.5">
            {STARTER_QUESTIONS.slice(0, VISIBLE_STARTER_COUNT).map((sq) => (
              <button
                key={sq}
                type="button"
                onClick={() => handleAsk(sq)}
                disabled={loading}
                className="rounded-lg border border-[#E2D8C8] dark:border-[#49404a] bg-[#F6F2EA] dark:bg-[#352e3a] px-3 py-2 text-left text-xs text-[#5a4e57] dark:text-[#d5cbd3] hover:border-[#422d40]/60 dark:hover:border-[#d3b984] hover:bg-[#f1e9d6] dark:hover:bg-[#3e3644] hover:text-[#342d35] dark:hover:text-[#eee6da] transition-colors cursor-pointer"
              >
                {sq}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowMoreIdeas((v) => !v)}
            aria-expanded={showMoreIdeas}
            className="mt-2.5 inline-flex items-center gap-1 rounded-lg px-1 py-1.5 text-xs font-semibold text-[#866c42] dark:text-[#d3b984] hover:text-[#342d35] dark:hover:text-[#eee6da] transition-colors cursor-pointer"
          >
            {showMoreIdeas ? 'Hide extra topics & questions' : 'More topics & questions'}
            {showMoreIdeas ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {showMoreIdeas && (
          <div className="mt-3 pt-3 border-t border-[#EAE2D6] dark:border-[#49404a] space-y-3">
            <div>
              <div className="pilgrim-eyebrow text-[#8a8085] dark:text-[#bbafb8] mb-2">
                Quick 1–2 word topic podcasts
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => handleAsk(topic)}
                    disabled={loading}
                    className="rounded-lg border border-[#d8c9a6] dark:border-[#5e4d37] bg-[#f1e9d6] dark:bg-[#332a24] px-3 py-1.5 text-xs font-semibold text-[#422d40] dark:text-[#d3b984] hover:border-[#422d40] dark:hover:border-[#d3b984] hover:bg-[#422d40] dark:hover:bg-[#573c54] hover:text-white transition-colors cursor-pointer"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {STARTER_QUESTIONS.slice(VISIBLE_STARTER_COUNT).map((sq) => (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleAsk(sq)}
                  disabled={loading}
                  className="rounded-lg border border-[#E2D8C8] dark:border-[#49404a] bg-[#F6F2EA] dark:bg-[#352e3a] px-3 py-2 text-left text-xs text-[#5a4e57] dark:text-[#d5cbd3] hover:border-[#422d40]/60 dark:hover:border-[#d3b984] hover:bg-[#f1e9d6] dark:hover:bg-[#3e3644] hover:text-[#342d35] dark:hover:text-[#eee6da] transition-colors cursor-pointer"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* LIVE ANDREW'S STUDY DESK — SHOWS REAL PDFS & PAGES BEING OPENED AND ANALYZED */}
      {loading && (
        <section className="mt-6 rounded-2xl border border-[#d8c9a6] dark:border-[#5e4d37] bg-[#fbf9f2] dark:bg-[#2c2630] p-5 sm:p-6 shadow-[0_14px_36px_rgba(34,30,26,0.06)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.35)]">
          <div className="flex items-center gap-2.5 pilgrim-eyebrow text-[#422d40] dark:text-[#d3b984]">
            <Loader2 className="h-4 w-4 animate-spin text-[#422d40] dark:text-[#d3b984]" />
            <span>Andrew’s Study Desk — Live PDF Inspection</span>
          </div>

          <div className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center gap-2.5 text-[#342d35] dark:text-[#eee6da]">
              {stage === 'searching' ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#866c42] dark:text-[#d3b984]" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#422d40] dark:text-[#d3b984]" />
              )}
              <span>
                {stage === 'searching'
                  ? `Searching ${stats.pdfCount} public-domain PDFs (${stats.totalPdfPages.toLocaleString()} indexed pages)…`
                  : `Opened ${livePassages.length} matching passage${livePassages.length === 1 ? '' : 's'} from the PDF archive`}
              </span>
            </div>

            {liveUniquePdfs.length > 0 && (
              <div className="ml-6 rounded-xl border border-[#E2D8C8] dark:border-[#49404a] bg-[#F6F2EA] dark:bg-[#262129] p-3">
                <div className="pilgrim-eyebrow text-[#866c42] dark:text-[#d3b984] mb-2">
                  PDF Pages Currently Open on Andrew’s Desk
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {liveUniquePdfs.map((src) => (
                    <span
                      key={`${src.id}-${src.pageLabel}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-2.5 py-1 text-xs text-[#342d35] dark:text-[#eee6da]"
                    >
                      <FileText className="h-3 w-3 text-[#422d40] dark:text-[#d3b984] shrink-0" />
                      <span className="font-semibold">{src.author}</span>
                      <span className="text-[#746b70] dark:text-[#bbafb8]">· {src.workTitle}</span>
                      <span className="font-mono text-[11px] text-[#866c42] dark:text-[#d3b984]">({src.pageLabel})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div
              className={`flex items-center gap-2.5 ${
                stage === 'analyzing' ? 'text-[#342d35] dark:text-[#eee6da] font-medium' : 'text-[#8a8085] dark:text-[#bbafb8]'
              }`}
            >
              {stage === 'analyzing' ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#422d40] dark:text-[#d3b984]" />
              ) : (
                <div className="h-4 w-4 shrink-0 rounded-full border border-[#dcd5c9] dark:border-[#49404a]" />
              )}
              <span>
                Reading these passages side by side and preparing Claire & Andrew’s grounded podcast discussion…
              </span>
            </div>
          </div>
        </section>
      )}

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-[#D99B8C] dark:border-[#7a3f37] bg-[#FDF1EE] dark:bg-[#3b2320] px-4 py-3 text-sm text-[#8A2F1C] dark:text-[#f3b5a7]">
          {errorMsg}
        </div>
      )}

      {/* ANDREW'S GROUNDED ANALYTICAL ANSWER */}
      {result && (
        <section className="mt-6 space-y-5">
          <div className="rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#2c2630] p-5 sm:p-7 shadow-[0_18px_44px_rgba(34,30,26,0.08)] dark:shadow-[0_18px_44px_rgba(0,0,0,0.4)]">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5 border-b border-[#EAE2D6] dark:border-[#49404a]">
              <div>
                <div className="inline-flex items-center gap-2 pilgrim-eyebrow text-[#422d40] dark:text-[#d3b984]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>
                    Claire &amp; Andrew Podcast ·{' '}
                    {result.abstained
                      ? 'No Direct PDF Match'
                      : `Analyzed ${result.sources.length} Public-Domain PDF Passages`}
                  </span>
                </div>
                <h2 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#342d35] dark:text-[#eee6da]">
                  {result.question}
                </h2>
              </div>

              {result.spokenText && (
                <button
                  type="button"
                  onClick={handleListenPodcast}
                  disabled={audioLoading}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-60 transition-colors cursor-pointer ${
                    isPlaying
                      ? 'bg-[#866c42] hover:bg-[#6f5733]'
                      : 'bg-[#422d40] dark:bg-[#573c54] hover:bg-[#302430] dark:hover:bg-[#6a4a66]'
                  }`}
                >
                  {audioLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Preparing podcast voices…</span>
                    </>
                  ) : isPlaying ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span>Playing Podcast · Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>{autoplayBlocked ? 'Tap to Play Podcast' : (result.dialogue?.length ? 'Listen: Claire & Andrew' : 'Listen with Andrew')}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* COMPACT STRIP OF EXACT PDF PAGES ANDREW EXAMINED */}
            {result.sources && result.sources.length > 0 && (
              <div className="mb-5 rounded-xl border border-[#E2D8C8] dark:border-[#49404a] bg-[#F6F2EA] dark:bg-[#262129] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="pilgrim-eyebrow text-[#866c42] dark:text-[#d3b984] mr-1">
                    PDFs Andrew Examined:
                  </span>
                  {result.sources.map((src, idx) => (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => jumpToSource(idx + 1)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-2 py-0.5 text-[11px] text-[#342d35] dark:text-[#eee6da] hover:border-[#422d40] dark:hover:border-[#d3b984] hover:bg-[#f1e9d6] dark:hover:bg-[#3e3644] transition-colors cursor-pointer"
                    >
                      <span className="font-bold text-[#422d40] dark:text-[#d3b984]">[{idx + 1}]</span>
                      <span className="font-medium">{src.author}</span>
                      <span className="font-mono text-[10px] text-[#746b70] dark:text-[#bbafb8]">{src.pageLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {result.dialogue && result.dialogue.length > 0 ? (
              <div className="space-y-3">
                {result.summary && (
                  <div className="rounded-xl border-l-4 border-[#866c42] dark:border-[#d3b984] bg-[#F6F2EA] dark:bg-[#262129] px-4 py-3 text-sm leading-relaxed text-[#2D261F] dark:text-[#eee6da]">
                    <span className="font-bold text-[#866c42] dark:text-[#d3b984] mr-1.5">Key Takeaway:</span>
                    {result.summary}
                  </div>
                )}
                <div className="space-y-2.5">
                  {result.dialogue.map((turn, tIdx) => {
                    const isClaire = turn.speaker === 'Claire';
                    const tokens = turn.text.split(/(\[\d+\])/g);
                    return (
                      <div
                        key={tIdx}
                        className={`rounded-xl border px-4 py-3 ${
                          isClaire
                            ? 'border-[#E6D4BE] dark:border-[#594934] bg-[#FBF6EE] dark:bg-[#332a24]'
                            : 'border-[#d8c9a6] dark:border-[#55445b] bg-[#f3ecf2] dark:bg-[#322836]'
                        }`}
                      >
                        <div
                          className={`pilgrim-eyebrow mb-1 ${
                            isClaire ? 'text-[#866c42] dark:text-[#d3b984]' : 'text-[#422d40] dark:text-[#e4cda0]'
                          }`}
                        >
                          {turn.speaker}
                        </div>
                        <p className="font-serif text-[16px] leading-[1.7] text-[#2A241E] dark:text-[#eee6da]">
                          {tokens.map((tok, k) => {
                            const m = tok.match(/^\[(\d+)\]$/);
                            if (m) {
                              const num = Number(m[1]);
                              return (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => jumpToSource(num)}
                                  title={`Verify verbatim PDF excerpt [${num}]`}
                                  className="mx-0.5 inline-flex items-center justify-center rounded border border-[#d8c9a6] dark:border-[#5e4d37] bg-[#fbf9f2] dark:bg-[#2c2630] px-1.5 py-0.5 align-baseline font-sans text-[11px] font-bold text-[#422d40] dark:text-[#d3b984] hover:bg-[#422d40] dark:hover:bg-[#573c54] hover:text-white transition-colors cursor-pointer"
                                >
                                  {num}
                                </button>
                              );
                            }
                            return <React.Fragment key={k}>{tok}</React.Fragment>;
                          })}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div>{renderProseWithCitations(result.answer)}</div>
            )}

            {!result.abstained && (
              <div className="mt-5 rounded-xl border border-dashed border-[#D8CCBA] dark:border-[#49404a] bg-[#FAF7F2] dark:bg-[#262129] p-4">
                <div className="pilgrim-eyebrow text-[#866c42] dark:text-[#d3b984] mb-2">
                  Continue the Podcast Discussion
                </div>
                {result.followUps && result.followUps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {result.followUps.map((fu) => (
                      <button
                        key={fu}
                        type="button"
                        onClick={() => handleAsk(fu, true)}
                        disabled={loading}
                        className="rounded-lg border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#352e3a] px-2.5 py-1.5 text-left text-xs text-[#5a4e57] dark:text-[#d5cbd3] hover:border-[#422d40] dark:hover:border-[#d3b984] hover:bg-[#f1e9d6] dark:hover:bg-[#3e3644] transition-colors cursor-pointer"
                      >
                        {fu}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && followUpInput.trim()) {
                        e.preventDefault();
                        void handleAsk(followUpInput, true);
                      }
                    }}
                    placeholder="Ask Claire & Andrew a follow-up question…"
                    className="flex-1 rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#231f25] px-3 py-2 text-xs sm:text-sm text-[#342d35] dark:text-[#eee6da] placeholder:text-[#8E8374] dark:placeholder:text-[#bbafb8] focus:border-[#422d40] dark:focus:border-[#d3b984] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => followUpInput.trim() && handleAsk(followUpInput, true)}
                    disabled={loading || !followUpInput.trim()}
                    className="rounded-xl bg-[#422d40] dark:bg-[#573c54] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#302430] dark:hover:bg-[#6a4a66] disabled:opacity-50 cursor-pointer"
                  >
                    Ask Follow-Up
                  </button>
                </div>
              </div>
            )}

            {/* BIBLICAL CHAPTER:VERSE REFERENCES ONLY */}
            {result.scriptureRefs && result.scriptureRefs.length > 0 && (
              <div className="mt-6 rounded-xl border border-[#E2D8C8] dark:border-[#49404a] bg-[#F1EADF] dark:bg-[#262129] px-4 py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 pilgrim-eyebrow text-[#866c42] dark:text-[#d3b984]">
                    <BookOpen className="h-3.5 w-3.5 text-[#422d40] dark:text-[#d3b984]" />
                    Bible Chapter:Verse Guideposts (Look Up in Your Own Bible):
                  </span>
                  {result.scriptureRefs.map((ref) => (
                    <span
                      key={ref}
                      className="rounded-md border border-[#d8c9a6] dark:border-[#5e4d37] bg-[#fbf9f2] dark:bg-[#332a24] px-2.5 py-0.5 text-xs font-semibold text-[#422d40] dark:text-[#d3b984]"
                    >
                      {ref}
                    </span>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-[#746b70] dark:text-[#bbafb8]">
                  Scripture is cited by chapter and verse only so you may read it in your own Bible without reproducing copyrighted translations.
                </p>
              </div>
            )}

            <p className="mt-4 text-[11px] text-[#8a8085] dark:text-[#bbafb8] leading-relaxed">
              Study reflection grounded strictly in pre-1929 public-domain PDFs below. AI synthesis can make mistakes—always verify against the verbatim excerpts underneath. Not spiritual counseling.
            </p>
          </div>

          {/* VERBATIM PUBLIC-DOMAIN PDF SOURCE CARDS */}
          {result.sources && result.sources.length > 0 && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="pilgrim-eyebrow text-[#866c42] dark:text-[#d3b984]">
                  Verify Directly in the Public-Domain PDFs ({result.sources.length} Excerpts)
                </h3>
                <span className="text-[11px] text-[#746b70] dark:text-[#bbafb8]">Click any card to read verbatim</span>
              </div>
              <div className="space-y-2.5">
                {result.sources.map((src, idx) => {
                  const num = idx + 1;
                  const isOpen = Boolean(expandedSources[src.id]);
                  const isHi = highlightedSourceIdx === num;
                  return (
                    <div
                      key={src.id}
                      id={`doctor-source-${num}`}
                      className={`rounded-xl border transition-all ${
                        isHi
                          ? 'border-[#422d40] dark:border-[#d3b984] bg-[#f1e9d6] dark:bg-[#332a24] shadow-sm'
                          : 'border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#2c2630]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSources((prev) => ({ ...prev, [src.id]: !prev[src.id] }))
                        }
                        className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-[#d8c9a6] dark:border-[#5e4d37] bg-[#422d40] dark:bg-[#573c54] px-1.5 text-[11px] font-bold text-white">
                              {num}
                            </span>
                            <span className="text-sm font-bold text-[#342d35] dark:text-[#eee6da]">
                              {src.author}
                            </span>
                            <span className="text-xs font-semibold text-[#866c42] dark:text-[#d3b984]">
                              — {src.workTitle}
                            </span>
                            <span className="rounded border border-[#dcd5c9] dark:border-[#49404a] bg-[#f3eee3] dark:bg-[#352e3a] px-2 py-0.5 text-[11px] font-mono text-[#746b70] dark:text-[#bbafb8]">
                              {src.pageLabel}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-[#746b70] dark:text-[#bbafb8] truncate">
                            {src.heading} · {src.edition}
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-[#746b70] dark:text-[#bbafb8] mt-1" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#746b70] dark:text-[#bbafb8] mt-1" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="border-t border-[#EAE2D6] dark:border-[#49404a] px-4 py-3.5 bg-[#FAF7F2]/60 dark:bg-[#262129] rounded-b-xl">
                          <div className="whitespace-pre-line font-serif text-[16px] leading-[1.75] text-[#2A241E] dark:text-[#eee6da]">
                            {src.excerpt}
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#746b70] dark:text-[#bbafb8]">
                            <FileText className="h-3.5 w-3.5 text-[#422d40] dark:text-[#d3b984]" />
                            <span>
                              Source PDF:{' '}
                              <code className="rounded bg-[#EFE8DC] dark:bg-[#352e3a] px-1.5 py-0.5 text-[#342d35] dark:text-[#eee6da]">
                                {src.pdfFilename}
                              </code>{' '}
                              ({src.pageLabel})
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ABOUT, COPYRIGHT-SAFE PDF SOURCES & PASTORAL NOTICE */}
      <section className="mt-12 rounded-2xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#2c2630] p-5 sm:p-7 shadow-[0_12px_32px_rgba(34,30,26,0.05)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.35)]">
        <div className="flex items-center gap-2 pilgrim-eyebrow text-[#866c42] dark:text-[#d3b984]">
          <Info className="h-4 w-4 text-[#422d40] dark:text-[#d3b984]" />
          <span>About This Archive, Public-Domain Sources &amp; Pastoral Notice</span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E2D8C8] dark:border-[#49404a] bg-[#F6F2EA] dark:bg-[#262129] p-4">
            <h3 className="text-sm font-bold text-[#342d35] dark:text-[#eee6da]">
              100% License-Free Public-Domain PDFs
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#746b70] dark:text-[#bbafb8]">
              Every answer is grounded strictly in{' '}
              <strong className="text-[#422d40] dark:text-[#d3b984]">{stats.pdfCount} verified pre-1929 public-domain PDFs</strong>{' '}
              ({stats.totalPdfPages.toLocaleString()} pages · {stats.totalPassages.toLocaleString()} indexed passages) of
              St. Augustine, St. Thomas Aquinas, St. Jerome, and fellow Doctors &amp; Early Fathers. Scripture is cited by{' '}
              <strong className="text-[#342d35] dark:text-[#eee6da]">Chapter:Verse only</strong> so copyrighted Bible translations are never reproduced.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2D8C8] dark:border-[#49404a] bg-[#F6F2EA] dark:bg-[#262129] p-4">
            <h3 className="text-sm font-bold text-[#342d35] dark:text-[#eee6da]">
              Closed-Book Grounding (Honest About AI Limits)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#746b70] dark:text-[#bbafb8]">
              Andrew searches only our license-free PDF archive first and synthesizes exclusively from retrieved excerpts,
              refusing to answer when no direct passage is found. Even with strict anti-invention safeguards,{' '}
              <strong className="text-[#866c42] dark:text-[#d3b984]">AI summaries can still make mistakes</strong>—please always verify
              against the verbatim PDF excerpts displayed beneath each answer.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2D8C8] dark:border-[#49404a] bg-[#F6F2EA] dark:bg-[#262129] p-4">
            <h3 className="text-sm font-bold text-[#342d35] dark:text-[#eee6da]">
              Not Spiritual Counseling
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#746b70] dark:text-[#bbafb8]">
              This archive is an educational study companion to help you explore the historic writings of the Saints. It is{' '}
              <strong className="text-[#866c42] dark:text-[#d3b984]">not spiritual counseling, pastoral direction, or sacramental advice</strong>,
              and never replaces a Catholic priest, spiritual director, or the living Magisterium of the Church.
            </p>
          </div>
        </div>

        {/* COLLAPSIBLE FULL 17-PDF BIBLIOGRAPHY */}
        <div className="mt-5 border-t border-[#EAE2D6] dark:border-[#49404a] pt-4">
          <button
            type="button"
            onClick={() => setShowBibliography((v) => !v)}
            className="inline-flex items-center gap-2 text-xs font-bold text-[#422d40] dark:text-[#d3b984] hover:text-[#422d40] dark:hover:text-[#e4cda0] hover:underline cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>
              {showBibliography ? 'Hide' : 'View'} Complete Bibliography ({works.length || 18} Public-Domain Works across {stats.pdfCount} PDFs)
            </span>
            {showBibliography ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {showBibliography && works.length > 0 && (
            <div className="mt-4 overflow-x-auto rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-[#fbf9f2] dark:bg-[#262129]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F1EADF] dark:bg-[#332a24] text-[#866c42] dark:text-[#d3b984] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-3 py-2.5">Saint / Doctor</th>
                    <th className="px-3 py-2.5">Work</th>
                    <th className="px-3 py-2.5">Public-Domain Edition</th>
                    <th className="px-3 py-2.5 text-right">PDF Pages</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE2D6] dark:divide-[#49404a] text-[#5a4e57] dark:text-[#d5cbd3]">
                  {works.map((w) => (
                    <tr key={w.slug} className="hover:bg-[#F6F2EA] dark:hover:bg-[#352e3a]">
                      <td className="px-3 py-2 font-semibold text-[#342d35] dark:text-[#eee6da] whitespace-nowrap">{w.author}</td>
                      <td className="px-3 py-2">{w.title}</td>
                      <td className="px-3 py-2 text-[#746b70] dark:text-[#bbafb8]">{w.edition}</td>
                      <td className="px-3 py-2 text-right font-mono text-[#746b70] dark:text-[#bbafb8]">
                        {w.total_pages.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

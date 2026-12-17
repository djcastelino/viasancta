'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Headphones, Loader2, Mic2, Pause, Play, Square } from 'lucide-react';
import { trackUmami } from '@/app/lib/analytics';
import { recordListening, updateListeningProgress } from '@/app/lib/recentListening';

export interface PodcastTurn {
  speaker: 'Claire' | 'Andrew';
  text: string;
}

interface PodcastDiscussionPlayerProps {
  topicType: 'saint' | 'architecture' | 'doctors';
  title: string;
  subtitle?: string;
  facts?: string[];
  story?: string;
  extra?: string;
  quote?: string;
  initialDialogue?: PodcastTurn[];
  summary?: string;
  speakEndpoint?: '/api/generate-audio' | '/api/doctors/speak';
  badgeLabel?: string;
}

export default function PodcastDiscussionPlayer({
  topicType,
  title,
  subtitle = '',
  facts = [],
  story = '',
  extra = '',
  quote = '',
  initialDialogue,
  summary: initialSummary = '',
  speakEndpoint = '/api/generate-audio',
  badgeLabel = 'Claire & Andrew · 2-Voice Podcast',
}: PodcastDiscussionPlayerProps) {
  const [dialogue, setDialogue] = useState<PodcastTurn[]>(
    Array.isArray(initialDialogue) ? initialDialogue : []
  );
  const [summary, setSummary] = useState<string>(initialSummary);
  const [loading, setLoading] = useState<boolean>(false);
  const [playing, setPlaying] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const pathname = usePathname();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const listeningKeyRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        if (listeningKeyRef.current && audioRef.current.currentTime > 2) {
          updateListeningProgress(
            listeningKeyRef.current,
            audioRef.current.currentTime,
            audioRef.current.duration,
          );
        }
        audioRef.current.pause();
      }
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
      }
    };
  }, []);

  function stopPlayback() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (listeningKeyRef.current) {
      updateListeningProgress(listeningKeyRef.current, undefined, audioRef.current?.duration);
    }
    setPlaying(false);
  }

  function unlockSafariAudio() {
    const audio = audioRef.current || new Audio();
    audioRef.current = audio;
    audio.preload = 'auto';
    audio.volume = 0.95;
    try {
      audio.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => audio.pause()).catch(() => {});
      }
    } catch {
      // ignore unlock error
    }
  }

  async function handlePlayToggle() {
    if (loading) return;

    if (playing && audioRef.current) {
      audioRef.current.pause();
      if (listeningKeyRef.current && audioRef.current.currentTime > 2) {
        updateListeningProgress(
          listeningKeyRef.current,
          audioRef.current.currentTime,
          audioRef.current.duration,
        );
      }
      setPlaying(false);
      return;
    }

    if (audioRef.current && urlRef.current && audioRef.current.src === urlRef.current) {
      try {
        await audioRef.current.play();
        listeningKeyRef.current = recordListening({
          kind: topicType === 'doctors' ? 'doctors' : 'podcast',
          title,
          subtitle: badgeLabel,
          href: pathname || '/',
          positionSec: audioRef.current.currentTime,
          durationSec: audioRef.current.duration,
        });
        setPlaying(true);
        return;
      } catch {
        // regenerate below if playback fails
      }
    }

    unlockSafariAudio();
    setLoading(true);
    setError('');
    trackUmami('seo_podcast_played', { topicType, title });

    try {
      let turns = dialogue;
      if (!turns.length) {
        const res = await fetch('/api/podcast-discussion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topicType: topicType === 'saint' ? 'saint' : 'architecture',
            title,
            subtitle,
            facts,
            story,
            extra,
            quote,
          }),
        });
        if (!res.ok) {
          throw new Error('Could not generate podcast script right now.');
        }
        const data = await res.json();
        turns = Array.isArray(data?.dialogue) ? data.dialogue : [];
        setDialogue(turns);
        if (typeof data?.summary === 'string' && data.summary) {
          setSummary(data.summary);
        }
      }

      if (!turns.length) {
        throw new Error('No discussion lines available.');
      }

      const audioRes = await fetch(speakEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dialogue: turns,
          text: turns.map((t) => `${t.speaker}: ${t.text}`).join(' '),
          rate: 1.0,
        }),
      });
      if (!audioRes.ok) {
        throw new Error('Voice synthesis is temporarily busy. Please read the transcript below.');
      }

      const blob = await audioRes.blob();
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
      }
      const url = URL.createObjectURL(blob);
      urlRef.current = url;

      const audio = audioRef.current || new Audio();
      audioRef.current = audio;
      audio.src = url;
      audio.onended = () => {
        setPlaying(false);
        updateListeningProgress(listeningKeyRef.current, undefined, audio.duration);
      };
      audio.onerror = () => {
        setPlaying(false);
        setError('Playback failed on this browser.');
      };
      await audio.play();
      listeningKeyRef.current = recordListening({
        kind: topicType === 'doctors' ? 'doctors' : 'podcast',
        title,
        subtitle: badgeLabel,
        href: pathname || '/',
        durationSec: audio.duration,
      });
      setPlaying(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load podcast audio right now.'
      );
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Claire and Andrew podcast discussion"
      className="my-6 rounded-2xl border border-[#d9ceb8] dark:border-[#49404a] bg-[#fffdf8] dark:bg-[#2c2630] p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7c5c2e] dark:text-[#d3b984]">
            <Headphones className="h-4 w-4" />
            <span>{badgeLabel}</span>
          </div>
          <h2 className="mt-1 font-serif text-xl font-normal text-[#342d35] dark:text-[#eee6da] sm:text-2xl">
            Listen: {title}
          </h2>
          {summary && (
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#5e565d] dark:text-[#d5cbd3]">
              {summary}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlayToggle}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#422d40] dark:bg-[#573c54] px-5 py-3 text-sm font-semibold text-[#f7f4ec] transition hover:bg-[#573c54] dark:hover:bg-[#6a4a66] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Preparing 2-Voice Audio…</span>
              </>
            ) : playing ? (
              <>
                <Pause className="h-4 w-4" />
                <span>Pause Podcast</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>
                  {dialogue.length ? 'Play Claire & Andrew Podcast' : 'Hear 45s Podcast Discussion'}
                </span>
              </>
            )}
          </button>

          {playing && (
            <button
              type="button"
              onClick={stopPlayback}
              aria-label="Stop audio"
              className="inline-flex items-center justify-center rounded-xl border border-[#dcd5c9] dark:border-[#49404a] bg-white dark:bg-[#352e3a] p-3 text-[#342d35] dark:text-[#eee6da] hover:bg-[#f7f4ec] dark:hover:bg-[#3e3644]"
            >
              <Square className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="status" className="mt-3 text-sm text-[#8a3b2c] dark:text-[#f0a392]">
          {error}
        </p>
      )}

      {dialogue.length > 0 && (
        <div className="mt-5 space-y-2.5 border-t border-[#e9e2d4] dark:border-[#49404a] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#746b70] dark:text-[#bbafb8]">
            <Mic2 className="h-3.5 w-3.5" />
            <span>Podcast Transcript</span>
          </div>
          {dialogue.map((turn, idx) => {
            const isClaire = turn.speaker === 'Claire';
            return (
              <div
                key={idx}
                className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
                  isClaire
                    ? 'border-[#e6dac6] dark:border-[#594934] bg-[#f9f4ea] dark:bg-[#332a24] text-[#342d35] dark:text-[#eee6da]'
                    : 'border-[#ddd7d9] dark:border-[#55445b] bg-[#f6f3f6] dark:bg-[#322836] text-[#2f2830] dark:text-[#eee6da]'
                }`}
              >
                <span
                  className={`mr-2 inline-block text-xs font-bold uppercase tracking-wider ${
                    isClaire ? 'text-[#866331] dark:text-[#d3b984]' : 'text-[#422d40] dark:text-[#e4cda0]'
                  }`}
                >
                  {turn.speaker}:
                </span>
                <span>{turn.text}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

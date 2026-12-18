"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Check, Compass, Flame, Landmark, Share2 } from "lucide-react";
import { watchLocalDay } from "@/app/lib/localCalendar";
import {
  recordDailyPilgrimageVisit,
  useDailyPilgrimageStreak,
} from "@/app/lib/dailyStreak";
import { shareOrDownloadDailyCard } from "@/app/lib/dailyShareCard";
import {
  useDailyArchitecture,
  type DailyArchitecture,
} from "@/app/lib/useDailyArchitecture";

export interface TodaySaint {
  date: string;
  id: string;
  saintName: string;
  feastDay: string;
  eraSpan: string;
}

export interface TodayChallengePreview {
  clue: string;
  testament: "Old" | "New";
  difficulty: "easy" | "medium" | "hard";
}

export type TodayChurch = DailyArchitecture & {
  architectureStyle?: string;
  built?: string;
};

interface SavedChallengeSnapshot {
  isComplete: boolean;
  isWon: boolean;
  guessCount: number;
  clue?: string;
}

const DAY_MS = 86400000;
const SCRIPTURE_START = Date.UTC(2026, 10, 3);

function selectSaintForDay(saints: TodaySaint[], day: string): TodaySaint | null {
  if (!saints.length || !day) return null;
  const exact = saints.find((s) => s.date === day);
  if (exact) return exact;
  let latestPast: TodaySaint | null = null;
  for (const saint of saints) {
    if (saint.date <= day) latestPast = saint;
  }
  return latestPast || saints[0];
}

function selectChallengeForDay(
  challenges: TodayChallengePreview[],
  day: string,
): TodayChallengePreview | null {
  if (!challenges.length || !day) return null;
  const [year, month, date] = day.split("-").map(Number);
  if (!year || !month || !date) return challenges[0];
  const elapsed = Math.round(
    (Date.UTC(year, month - 1, date) - SCRIPTURE_START) / DAY_MS,
  );
  const index =
    ((elapsed % challenges.length) + challenges.length) % challenges.length;
  return challenges[index];
}

function readSavedChallengeForDay(day: string): SavedChallengeSnapshot | null {
  if (!day || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("scriptureChallenge");
    if (!raw) return null;
    const saved = JSON.parse(raw) as {
      challengeDate?: string;
      isComplete?: boolean;
      isWon?: boolean;
      guesses?: string[];
      cluesRevealed?: number;
      targetChallenge?: { clues?: string[] } | null;
    };
    if (
      saved?.challengeDate === day &&
      saved.targetChallenge &&
      (saved.isComplete ||
        (saved.guesses?.length ?? 0) > 0 ||
        (saved.cluesRevealed ?? 1) > 1)
    ) {
      return {
        isComplete: Boolean(saved.isComplete),
        isWon: Boolean(saved.isWon),
        guessCount: saved.guesses?.length ?? 0,
        clue:
          Array.isArray(saved.targetChallenge.clues) &&
          saved.targetChallenge.clues[0]
            ? saved.targetChallenge.clues[0]
            : undefined,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export default function HomeTodayStrip({
  saints,
  challenges,
  churches,
}: {
  saints: TodaySaint[];
  challenges: TodayChallengePreview[];
  churches: TodayChurch[];
}) {
  const [{ day, savedToday }, setDailyState] = useState<{
    day: string;
    savedToday: SavedChallengeSnapshot | null;
  }>({ day: "", savedToday: null });
  const [shareStatus, setShareStatus] = useState<"idle" | "shared" | "downloaded">("idle");
  const streak = useDailyPilgrimageStreak();
  const church = useDailyArchitecture(churches);

  useEffect(
    () =>
      watchLocalDay((nextDay) => {
        recordDailyPilgrimageVisit(nextDay);
        setDailyState({
          day: nextDay,
          savedToday: readSavedChallengeForDay(nextDay),
        });
      }),
    [],
  );

  const handleShareCard = async () => {
    const outcome = await shareOrDownloadDailyCard({
      dateLabel: formattedDate || "DAILY REFLECTION",
      dayKey: day,
      saintName: saint?.saintName || "Today’s Saint",
      saintMeta: saint
        ? `Feast: ${saint.feastDay} · ${saint.eraSpan}`
        : "Explore all 365 saints",
      scriptureClue:
        displayClue || "Six clues. One biblical discovery every day.",
      scriptureMeta: todayChallenge
        ? `${todayChallenge.testament} Testament · ${todayChallenge.difficulty} · 6 clues`
        : "Daily Six-Clue Scripture Challenge",
      churchName: church?.name || "Today’s Sacred Space",
      churchMeta: church
        ? `${church.location.city}, ${church.location.country}${
            church.architectureStyle ? ` · ${church.architectureStyle}` : ""
          }`
        : "Sacred Architecture Audio Tour",
    });
    if (outcome === "shared" || outcome === "downloaded") {
      setShareStatus(outcome);
      window.setTimeout(() => setShareStatus("idle"), 3000);
    }
  };

  const formattedDate = day
    ? new Date(`${day}T12:00:00`)
        .toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        })
        .toUpperCase()
    : "";

  const saint = selectSaintForDay(saints, day);
  const todayChallenge = selectChallengeForDay(challenges, day);
  const displayClue = savedToday?.clue || todayChallenge?.clue;

  return (
    <section className="pilgrim-today" aria-labelledby="today-strip-title">
      <div className="pilgrim-today-inner">
        <div className="pilgrim-today-head">
          <p id="today-strip-title" className="pilgrim-eyebrow">
            TODAY ON DIVINE PILGRIM
          </p>
          <div className="pilgrim-today-right">
            {streak.currentStreak >= 1 && (
              <span
                className="pilgrim-streak-pill"
                title={`Daily pilgrimage visits: ${streak.totalDays} total · Best ${streak.bestStreak}-day streak`}
              >
                <Flame size={13} strokeWidth={1.6} aria-hidden="true" />
                <span>
                  {streak.currentStreak}-day streak
                  {streak.bestStreak > streak.currentStreak
                    ? ` · Best ${streak.bestStreak}`
                    : ""}
                </span>
              </span>
            )}
            <span className="pilgrim-today-date">
              {formattedDate || "UPDATED AT LOCAL MIDNIGHT"}
            </span>
            <button
              type="button"
              onClick={() => void handleShareCard()}
              className="pilgrim-today-share"
              aria-label="Download or share Today's 9:16 card"
            >
              {shareStatus === "idle" ? (
                <Share2 size={14} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Check size={14} strokeWidth={1.7} aria-hidden="true" />
              )}
              <span>
                {shareStatus === "shared"
                  ? "Card shared"
                  : shareStatus === "downloaded"
                    ? "Card saved"
                    : "Share 9:16 Card"}
              </span>
            </button>
          </div>
        </div>

        <div className="pilgrim-today-grid">
          <Link
            href={
              saint ? `/saints/${encodeURIComponent(saint.id)}` : "/saints"
            }
            className="pilgrim-today-card"
          >
            <div>
              <div className="pilgrim-today-kicker">
                <Compass size={15} strokeWidth={1.3} aria-hidden="true" />
                <span className="pilgrim-eyebrow">SAINT OF THE DAY</span>
              </div>
              <h3>{saint?.saintName || "Today’s Saint"}</h3>
              <p className="pilgrim-today-detail">
                {saint
                  ? `Feast: ${saint.feastDay} · ${saint.eraSpan}`
                  : "Opening today’s saint trail…"}
              </p>
            </div>
            <span className="pilgrim-today-cta">
              Meet today’s saint <ArrowUpRight size={15} aria-hidden="true" />
            </span>
          </Link>

          <Link href="/challenge" className="pilgrim-today-card">
            <div>
              <div className="pilgrim-today-kicker">
                <BookOpen size={15} strokeWidth={1.3} aria-hidden="true" />
                <span className="pilgrim-eyebrow">
                  {savedToday?.isComplete
                    ? "SCRIPTURE CHALLENGE · COMPLETED"
                    : "SCRIPTURE CHALLENGE · CLUE 1 OF 6"}
                </span>
              </div>
              {savedToday?.isComplete ? (
                <h3>
                  {savedToday.isWon
                    ? `Solved in ${savedToday.guessCount}/6`
                    : "Today’s challenge complete"}
                </h3>
              ) : (
                <h3 className={displayClue ? "pilgrim-today-quote" : undefined}>
                  {displayClue
                    ? `“${displayClue}”`
                    : "Six clues. One biblical figure."}
                </h3>
              )}
              <p className="pilgrim-today-detail">
                {savedToday?.isComplete
                  ? "Revisit today’s biblical figure and reflection."
                  : todayChallenge
                    ? `${todayChallenge.testament} Testament · ${todayChallenge.difficulty} · 6 clues`
                    : "Opening today’s first clue…"}
              </p>
            </div>
            <span className="pilgrim-today-cta">
              {savedToday?.isComplete
                ? "View reflection"
                : "Guess today’s figure"}{" "}
              <ArrowUpRight size={15} aria-hidden="true" />
            </span>
          </Link>

          <Link href="/sacred-architecture" className="pilgrim-today-card">
            <div>
              <div className="pilgrim-today-kicker">
                <Landmark size={15} strokeWidth={1.3} aria-hidden="true" />
                <span className="pilgrim-eyebrow">ARCHITECTURE OF THE DAY</span>
              </div>
              <h3>{church?.name || "Today’s Sacred Space"}</h3>
              <p className="pilgrim-today-detail">
                {church
                  ? `${church.location.city}, ${church.location.country}${
                      church.architectureStyle
                        ? ` · ${church.architectureStyle}`
                        : ""
                    }`
                  : "Opening today’s sacred space…"}
              </p>
            </div>
            <span className="pilgrim-today-cta">
              Explore &amp; listen <ArrowUpRight size={15} aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

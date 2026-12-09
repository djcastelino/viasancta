"use client";
import { useEffect, useState } from "react";
import { dailyChallengeIndex, watchLocalDay } from "./localCalendar";
import { architectureHeroImage, type DailyArchitecture } from "./architectureImage";

export { architectureHeroImage, type DailyArchitecture };

/** Shared by the homepage hero and the Sacred Architecture page. */
export function useDailyArchitecture<T extends DailyArchitecture>(churches: T[]): T | null {
  const [day, setDay] = useState("");
  useEffect(() => watchLocalDay(setDay), []);
  if (!day || !churches.length) return null;
  const date = new Date(`${day}T12:00:00`);
  const index = (dailyChallengeIndex(churches.length, date) + churches.length - 1) % churches.length;
  return churches[index];
}

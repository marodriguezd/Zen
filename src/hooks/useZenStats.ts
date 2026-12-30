// Aggregated habit statistics, active streak calculation, and recent activity history.
import { useState, useEffect, useCallback } from 'react';
import { loadWimHofStore, computeStoreStreak } from '../services/zenStore';

export interface RecentActivityItem {
  id: string;
  type: 'breathing' | 'hydro';
  date: string;
  title: string;
  summary: string;
  detail: string;
  sensations?: string[];
}

export interface ZenStats {
  totalBreathingSessions: number;
  totalRetentionSeconds: number;
  totalHydroSessions: number;
  totalColdSeconds: number;
  isBreathingDoneToday: boolean;
  isHydroDoneToday: boolean;
  habitsCompletedToday: number;
  combinedStreak: number;
  recentActivities: RecentActivityItem[];
}

function isSameDay(d1: Date, d2: Date) {
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
}

export interface TimeSecondPart {
  text: string;
  unit?: boolean;
}

// A duration splits into figure and unit parts. The figures render in
// Syne (the display face), whose wide lowercase «s» makes a bare «0s»
// read as «OS» — the thin space alone did not fix it (Neon audit
// A9.3 / D9) — so display surfaces (TimeFigure) set each unit as a
// small body-font sub-label, the way the approved preview sets the
// hex-slot subs, while plain-text consumers join the parts through
// formatTimeSeconds. Once minutes appear the seconds are zero-padded
// to the preview's «65m 05s» shape (Neon audit A9).
export function formatTimeSecondParts(seconds: number): TimeSecondPart[] {
  if (seconds < 60) return [{ text: `${Math.round(seconds)}` }, { text: '\u2009s', unit: true }];
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  if (s === 0) return [{ text: `${m}` }, { text: 'm', unit: true }];
  return [
    { text: `${m}` },
    { text: 'm', unit: true },
    { text: ` ${String(s).padStart(2, '0')}` },
    { text: 's', unit: true },
  ];
}

export function formatTimeSeconds(seconds: number): string {
  return formatTimeSecondParts(seconds)
    .map((part) => part.text)
    .join('');
}

// The recent-activity summaries are user-facing count labels, so the hook
// takes the active language dictionary: the round unit must follow the
// app language and agree in number (device QA, 1.1.2 defect 10 — the
// summaries used to hardcode Spanish «rondas», even for a count of 1).
export function useZenStats(langDict: Record<string, string> = {}) {
  const [stats, setStats] = useState<ZenStats>({
    totalBreathingSessions: 0,
    totalRetentionSeconds: 0,
    totalHydroSessions: 0,
    totalColdSeconds: 0,
    isBreathingDoneToday: false,
    isHydroDoneToday: false,
    habitsCompletedToday: 0,
    combinedStreak: 0,
    recentActivities: [],
  });

  const loadStats = useCallback(() => {
    // Read from the unified store through the zenStore API (Block 2, audit
    // finding 23). The previous implementation read only the sub-apps'
    // legacy keys and computed its own streak, so push-up-only days were
    // missing and the streak shown in Progress could disagree with the one
    // used to evaluate badges. loadWimHofStore() already reconciles any
    // sessions the sub-apps recorded directly into their legacy keys, and
    // computeStoreStreak() is the single streak algorithm for the whole app.
    const roundUnitFor = (count: number): string =>
      count === 1 ? langDict.roundUnit || 'ronda' : langDict.roundsUnit || 'rondas';
    const store = loadWimHofStore();
    const breathingHistory = store.breathingHistory;
    const hydroHistory = store.coldHistory;

    const today = new Date();
    let totalRetention = 0;
    let totalCold = 0;
    let isBreathingToday = false;
    let isHydroToday = false;
    const activities: RecentActivityItem[] = [];

    breathingHistory.forEach((item) => {
      const d = new Date(item.date);
      const retention =
        Number(item.totalRetentionTime) ||
        (Array.isArray(item.retentionTimes) ? item.retentionTimes.reduce((acc, n) => acc + (Number(n) || 0), 0) : 0);
      totalRetention += retention;
      if (isSameDay(d, today)) isBreathingToday = true;

      activities.push({
        id: item.id || `b-${item.date}`,
        type: 'breathing',
        date: d.toISOString(),
        title: 'Bubble Breathing',
        summary: `${item.rounds || 1} ${roundUnitFor(item.rounds || 1)}`,
        detail: `${langDict.activityApneaLabel || 'Apnea'}: ${formatTimeSeconds(retention)}`,
        sensations: item.sensations,
      });
    });

    hydroHistory.forEach((item) => {
      const d = new Date(item.date);
      totalCold += Number(item.totalColdTime) || 0;
      if (isSameDay(d, today)) isHydroToday = true;

      const tempBadge =
        item.waterTemp !== undefined && item.waterTemp !== null ? ` • ${item.waterTemp}°${item.tempUnit || 'C'}` : '';

      activities.push({
        id: item.id || `h-${item.date}`,
        type: 'hydro',
        date: d.toISOString(),
        title: 'HydroCycle',
        summary: `${item.rounds || 1} ${roundUnitFor(item.rounds || 1)}${tempBadge}`,
        detail: `${langDict.activityColdLabel || 'Frío'}: ${formatTimeSeconds(item.totalColdTime || 0)}`,
        sensations: item.sensations,
      });
    });

    activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const habitsDone = (isBreathingToday ? 1 : 0) + (isHydroToday ? 1 : 0);
    const streak = computeStoreStreak(store);

    setStats({
      totalBreathingSessions: breathingHistory.length,
      totalRetentionSeconds: totalRetention,
      totalHydroSessions: hydroHistory.length,
      totalColdSeconds: totalCold,
      isBreathingDoneToday: isBreathingToday,
      isHydroDoneToday: isHydroToday,
      habitsCompletedToday: habitsDone,
      combinedStreak: streak,
      recentActivities: activities.slice(0, 10),
    });
    // langDict is a dependency so a language change re-renders the
    // localized count labels in the recent-activity summaries.
  }, [langDict]);

  useEffect(() => {
    loadStats();
    window.addEventListener('storage', loadStats);
    window.addEventListener('zen-sync', loadStats);
    window.addEventListener('zen-store-update', loadStats);
    window.addEventListener('subapp-sync', loadStats);
    return () => {
      window.removeEventListener('storage', loadStats);
      window.removeEventListener('zen-sync', loadStats);
      window.removeEventListener('zen-store-update', loadStats);
      window.removeEventListener('subapp-sync', loadStats);
    };
  }, [loadStats]);

  return { stats, refreshStats: loadStats };
}

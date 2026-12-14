// Civil-day streak computation — the ONE streak algorithm for the whole
// app (audit V-11). It previously existed in three copies: here in spirit
// inside zenStore's computeStoreStreak, and as two byte-identical files in
// the vendored submodules' utils/streak.ts. Those two files are now shims
// re-exporting this module, and computeStoreStreak delegates here, so the
// streak a submodule displays can never disagree with the one the hub
// uses to evaluate badges.
//
// Streaks are counted in *calendar days*, not in 24-hour spans: each date
// is reduced to a day number built from its local year/month/day
// components via Date.UTC, so a DST day of 23 or 25 hours still counts as
// exactly one day and two consecutive calendar days always differ by
// exactly 1. The previous implementation subtracted local midnights in
// milliseconds and floored by 86400000, which breaks on DST transitions
// (Block 2, audit finding 23).

export function civilDayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

export function computeStreaks(
  dates: Array<Date | string | number>,
  now: Date = new Date(),
): { currentStreak: number; longestStreak: number } {
  const dayNumbers = [
    ...new Set(dates.map((d) => civilDayNumber(d instanceof Date ? d : new Date(d))).filter((n) => Number.isFinite(n))),
  ].sort((a, b) => b - a); // Descending

  let longestStreak = 0;
  let run = 0;
  let prev: number | null = null;
  for (const n of dayNumbers) {
    run = prev !== null && prev - n === 1 ? run + 1 : 1;
    if (run > longestStreak) longestStreak = run;
    prev = n;
  }

  // Current streak only counts when the most recent session day is today
  // or yesterday (the hub's rule): anchor on today if it has a session,
  // else on yesterday, and count the consecutive run ending at the anchor.
  const daySet = new Set(dayNumbers);
  const today = civilDayNumber(now);
  const anchor = daySet.has(today) ? today : daySet.has(today - 1) ? today - 1 : null;
  let currentStreak = 0;
  if (anchor !== null) {
    let n = anchor;
    while (daySet.has(n)) {
      currentStreak++;
      n--;
    }
  }

  return { currentStreak, longestStreak };
}

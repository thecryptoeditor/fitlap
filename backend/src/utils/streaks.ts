import { addDays, localDateKey, startOfDay, startOfWeek } from './fitness';

/**
 * Workout streaks from session start times, in the user's local calendar.
 * - day streak: consecutive days with at least one workout
 * - week streak: consecutive Monday–Sunday weeks with at least one workout
 * A current streak stays alive through today / this week even before today's workout is logged.
 */
export function workoutStreaks(dates: Date[], tzOffset: number, now = new Date()) {
  const dayKeys = new Set(dates.map((d) => localDateKey(d, tzOffset)));
  const weekKeys = new Set(dates.map((d) => localDateKey(startOfWeek(d, tzOffset), tzOffset)));

  const longest = (keys: Set<string>, stepDays: number) => {
    const sorted = [...keys].sort();
    let best = 0;
    let run = 0;
    let prev: number | null = null;
    for (const k of sorted) {
      const t = Date.parse(`${k}T00:00:00Z`);
      run = prev != null && Math.round((t - prev) / 86_400_000) === stepDays ? run + 1 : 1;
      best = Math.max(best, run);
      prev = t;
    }
    return best;
  };

  const current = (keys: Set<string>, start: Date, stepDays: number) => {
    let cursor = start;
    // Today/this week may not have a workout yet; the streak then counts from the previous period.
    if (!keys.has(localDateKey(cursor, tzOffset))) cursor = addDays(cursor, -stepDays);
    let n = 0;
    while (keys.has(localDateKey(cursor, tzOffset))) {
      n += 1;
      cursor = addDays(cursor, -stepDays);
    }
    return n;
  };

  return {
    activeDays: dayKeys.size,
    longestDayStreak: longest(dayKeys, 1),
    currentDayStreak: current(dayKeys, startOfDay(now, tzOffset), 1),
    longestWeekStreak: longest(weekKeys, 7),
    currentWeekStreak: current(weekKeys, startOfWeek(now, tzOffset), 7),
  };
}

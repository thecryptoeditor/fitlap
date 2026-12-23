/** Pure fitness calculations shared across modules. Weights are always kilograms internally. */

export const KG_PER_LB = 0.45359237;

export function toKg(value: number, unit: 'kg' | 'lbs'): number {
  return unit === 'lbs' ? value * KG_PER_LB : value;
}

export function round(value: number, decimals = 1): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

export function calculateBmi(weightKg?: number | null, heightCm?: number | null): number | null {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  return round(weightKg / (m * m), 1);
}

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese';

export function bmiCategory(bmi: number | null): BmiCategory | null {
  if (bmi == null) return null;
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

export function ageFromDob(dob?: Date | null): number | null {
  if (!dob) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
}

/** Progress (0-100) from a starting value towards a target, works for both loss and gain. */
export function progressTowards(start?: number | null, current?: number | null, target?: number | null): number | null {
  if (start == null || current == null || target == null) return null;
  if (start === target) return current === target ? 100 : 0;
  const pct = ((start - current) / (start - target)) * 100;
  return Math.max(0, Math.min(100, round(pct, 0)));
}

/*
 * Calendar helpers. `tzOffset` is the client's `Date.getTimezoneOffset()` in minutes
 * (e.g. -330 for IST), so "today" and "this week" match the user's phone, not the server.
 */

/** Start of the user's local day containing `date`, returned as a UTC instant. */
export function startOfDay(date: Date = new Date(), tzOffset = 0): Date {
  const local = new Date(date.getTime() - tzOffset * 60_000);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() + tzOffset * 60_000);
}

/** Monday 00:00 of the user's local week containing `date`. */
export function startOfWeek(date: Date = new Date(), tzOffset = 0): Date {
  const dayStart = startOfDay(date, tzOffset);
  const localDay = new Date(dayStart.getTime() - tzOffset * 60_000).getUTCDay();
  const sinceMonday = (localDay + 6) % 7;
  return addDays(dayStart, -sinceMonday);
}

/** First day of the user's local month containing `date`. */
export function startOfMonth(date: Date = new Date(), tzOffset = 0): Date {
  const local = new Date(date.getTime() - tzOffset * 60_000);
  const first = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1);
  return new Date(first + tzOffset * 60_000);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

/** YYYY-MM-DD in the user's local calendar. */
export function localDateKey(date: Date, tzOffset = 0): string {
  return new Date(date.getTime() - tzOffset * 60_000).toISOString().slice(0, 10);
}

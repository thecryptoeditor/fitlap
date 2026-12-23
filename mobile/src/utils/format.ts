import type { WeightUnit } from '../types/api';

export const KG_PER_LB = 0.45359237;

export function kgToUnit(kg: number, unit: WeightUnit): number {
  return unit === 'lbs' ? kg / KG_PER_LB : kg;
}

export function unitToKg(value: number, unit: WeightUnit): number {
  return unit === 'lbs' ? value * KG_PER_LB : value;
}

export function round(value: number, decimals = 1): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

/** "72.4" (no unit) - for metric displays where the unit is rendered separately. */
export function weightValue(kg: number | null | undefined, unit: WeightUnit, decimals = 1): string {
  if (kg == null) return '—';
  return round(kgToUnit(kg, unit), decimals).toFixed(decimals);
}

/** "72.4 kg" */
export function formatWeight(kg: number | null | undefined, unit: WeightUnit, decimals = 1): string {
  if (kg == null) return '—';
  return `${weightValue(kg, unit, decimals)} ${unit}`;
}

/** "+1.2 kg" / "−0.8 kg" */
export function formatWeightDelta(kg: number | null | undefined, unit: WeightUnit): string {
  if (kg == null) return '—';
  const v = round(kgToUnit(kg, unit), 1);
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  return `${sign}${Math.abs(v).toFixed(1)} ${unit}`;
}

/** Large volume numbers: 12,450 kg → "12.5k kg" */
export function formatVolume(kg: number, unit: WeightUnit): string {
  const v = kgToUnit(kg, unit);
  if (v >= 1_000_000) return `${round(v / 1_000_000, 1)}M ${unit}`;
  if (v >= 10_000) return `${round(v / 1000, 1)}k ${unit}`;
  return `${Math.round(v).toLocaleString()} ${unit}`;
}

/** 3725 → "1h 2m", 540 → "9m", 42 → "42s" */
export function formatDuration(seconds: number): string {
  if (!seconds) return '0m';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m`;
  return `${seconds}s`;
}

/** 90 → "1:30" */
export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** snake_case enum → "Title Case" */
export function humanize(value: string | null | undefined): string {
  if (!value) return '—';
  return value
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export const LABELS: Record<string, string> = {
  full_body: 'Full Body',
  pull_up_bar: 'Pull-up Bar',
  cardio_machine: 'Cardio Machine',
  none: 'No Equipment',
  prefer_not_to_say: 'Prefer not to say',
  hiit: 'HIIT',
  lose_weight: 'Lose weight',
  build_muscle: 'Build muscle',
  increase_strength: 'Get stronger',
  improve_endurance: 'Improve endurance',
  stay_fit: 'Stay fit',
  improve_flexibility: 'Improve flexibility',
};

export const label = (value: string | null | undefined) => (value ? (LABELS[value] ?? humanize(value)) : '—');

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Mar 4" */
export function shortDate(input: string | Date): string {
  const d = new Date(input);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Mar 4, 2026" */
export function longDate(input: string | Date): string {
  const d = new Date(input);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** "Today", "Yesterday", "3 days ago", or "Mar 4" */
export function relativeDay(input: string | Date): string {
  const d = new Date(input);
  const today = new Date();
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(today) - startOf(d)) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 1 && diff < 7) return `${diff} days ago`;
  return shortDate(d);
}

/** Parses a user-typed decimal ("72,5" or "72.5"). Returns null when empty/invalid. */
export function parseDecimal(text: string): number | null {
  const cleaned = text.replace(',', '.').trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function cmToFeetInches(cm: number): { ft: number; inch: number } {
  const totalIn = cm / 2.54;
  const ft = Math.floor(totalIn / 12);
  return { ft, inch: Math.round(totalIn - ft * 12) };
}

import type { ExerciseType, PerformedSet, PlannedSet, WeightUnit } from '../../types/api';
import { formatClock, kgToUnit, round } from '../../utils/format';

export const emptySet = (restSeconds: number | null = null, completed = false): PerformedSet => ({
  reps: null,
  weightKg: null,
  durationSeconds: null,
  distanceKm: null,
  restSeconds,
  completed,
});

/** New set for an exercise: copies the last set's numbers so adding sets is one tap. */
export function nextSet(sets: PerformedSet[], restSeconds: number | null, completed = false): PerformedSet {
  const last = sets[sets.length - 1];
  return last ? { ...last, completed } : emptySet(restSeconds, completed);
}

export const toPerformed = (s: PlannedSet, completed = false): PerformedSet => ({ ...s, distanceKm: null, completed });

/** Short human description of a set: "60 kg × 8", "BW × 15", "10:00 · 2 km". */
export function describeSet(s: Pick<PerformedSet, 'reps' | 'weightKg' | 'durationSeconds' | 'distanceKm'>, type: ExerciseType, unit: WeightUnit): string {
  if (type === 'cardio') {
    const parts = [];
    if (s.durationSeconds) parts.push(formatClock(s.durationSeconds));
    if (s.distanceKm) parts.push(`${round(s.distanceKm, 2)} km`);
    return parts.join(' · ') || '—';
  }
  const w = s.weightKg ? `${round(kgToUnit(s.weightKg, unit), 1)} ${unit}` : type === 'bodyweight' ? 'BW' : '—';
  return `${w} × ${s.reps ?? '—'}`;
}

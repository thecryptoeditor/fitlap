import type { Ionicons } from '@expo/vector-icons';
import type { Goal, GoalType, WeightUnit } from '../types/api';
import { kgToUnit, round } from './format';

export const GOAL_META: Record<GoalType, { label: string; description: string; icon: keyof typeof Ionicons.glyphMap; usesWeight: boolean }> = {
  target_weight: { label: 'Body weight', description: 'Reach a target body weight', icon: 'scale-outline', usesWeight: true },
  weekly_workouts: { label: 'Weekly workouts', description: 'Train a number of times every week', icon: 'calendar-outline', usesWeight: false },
  daily_activity: { label: 'Daily activity', description: 'Active minutes every day', icon: 'flame-outline', usesWeight: false },
  exercise_strength: { label: 'Strength', description: 'Lift a target weight on an exercise', icon: 'barbell-outline', usesWeight: true },
  exercise_reps: { label: 'Reps', description: 'Hit a rep count in one set', icon: 'repeat-outline', usesWeight: false },
};

/** Goal value in the user's unit with its label: "75 kg", "4 workouts", "30 min", "12 reps". */
export function goalValue(type: GoalType, value: number | null, unit: WeightUnit, fallbackUnit = ''): string {
  if (value == null) return '—';
  if (GOAL_META[type].usesWeight) return `${round(kgToUnit(value, unit), 1)} ${unit}`;
  const suffix = { weekly_workouts: value === 1 ? 'workout' : 'workouts', daily_activity: 'min', exercise_reps: 'reps' }[type as string] ?? fallbackUnit;
  return `${round(value, 1)} ${suffix}`.trim();
}

/** "12 days left", "Due today", "3 days overdue", or null without a deadline. */
export function deadlineText(goal: Pick<Goal, 'deadline' | 'status'>): string | null {
  if (!goal.deadline || goal.status !== 'active') return null;
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(new Date(goal.deadline)) - day(new Date())) / 86_400_000);
  if (diff === 0) return 'Due today';
  if (diff > 0) return `${diff} day${diff === 1 ? '' : 's'} left`;
  return `${-diff} day${diff === -1 ? '' : 's'} overdue`;
}

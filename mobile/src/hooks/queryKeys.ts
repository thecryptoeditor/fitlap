import type { ExerciseFilters } from '../types/api';

/** Centralized React Query keys so invalidation stays consistent. */
export const qk = {
  me: ['me'] as const,
  dashboard: ['dashboard'] as const,
  exercises: (filters: ExerciseFilters) => ['exercises', 'list', filters] as const,
  exercisesAll: ['exercises'] as const,
  exercise: (id: string) => ['exercises', 'detail', id] as const,
  categories: ['exercises', 'categories'] as const,
  favourites: ['favourites'] as const,
  weightsAll: ['weights'] as const,
  weightHistory: ['weights', 'history'] as const,
  weightStats: (range: string, from?: string, to?: string) => ['weights', 'stats', range, from ?? null, to ?? null] as const,
  weight: (id: string) => ['weights', 'detail', id] as const,
  workoutsAll: ['workouts'] as const,
  workouts: (template?: boolean) => ['workouts', 'list', template ?? 'all'] as const,
  workout: (id: string) => ['workouts', 'detail', id] as const,
  sessionsAll: ['sessions'] as const,
  sessionHistory: ['sessions', 'history'] as const,
  activeSession: ['sessions', 'active'] as const,
  session: (id: string) => ['sessions', 'detail', id] as const,
};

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
};

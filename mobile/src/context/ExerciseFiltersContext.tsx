import React, { createContext, useContext, useMemo, useState } from 'react';
import type { ExerciseFilters } from '../types/api';

type Filters = Omit<ExerciseFilters, 'search'>;

interface Ctx {
  filters: Filters;
  setFilters: (f: Filters) => void;
  reset: () => void;
  activeCount: number;
}

const DEFAULT: Filters = { sort: 'name' };
const FiltersContext = createContext<Ctx | null>(null);

/** Shares library filters between the Exercises tab and the Filters modal. */
export function ExerciseFiltersProvider({ children }: { children: React.ReactNode }) {
  const [filters, setFilters] = useState<Filters>(DEFAULT);
  const value = useMemo<Ctx>(
    () => ({
      filters,
      setFilters,
      reset: () => setFilters(DEFAULT),
      activeCount:
        (filters.category?.length ?? 0) +
        (filters.equipment?.length ?? 0) +
        (filters.difficulty?.length ?? 0) +
        (filters.type?.length ?? 0) +
        (filters.favourites ? 1 : 0) +
        (filters.sort && filters.sort !== 'name' ? 1 : 0),
    }),
    [filters],
  );
  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useExerciseFilters() {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error('useExerciseFilters must be used inside ExerciseFiltersProvider');
  return ctx;
}

import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { exerciseApi, favouriteApi } from '../services/api';
import type { Exercise, ExerciseFilters, ExerciseSummary, Paginated } from '../types/api';
import { qk } from './queryKeys';

const PAGE_SIZE = 30;

/** Paginated (infinite scroll) exercise list for the given filters. */
export function useExerciseList(filters: ExerciseFilters) {
  return useInfiniteQuery({
    queryKey: qk.exercises(filters),
    queryFn: ({ pageParam }) => exerciseApi.list(filters, pageParam, PAGE_SIZE),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
    staleTime: 5 * 60_000,
  });
}

export function useExercise(id: string) {
  return useQuery({ queryKey: qk.exercise(id), queryFn: () => exerciseApi.get(id), staleTime: 5 * 60_000 });
}

export function useCategories() {
  return useQuery({ queryKey: qk.categories, queryFn: exerciseApi.categories, staleTime: 30 * 60_000 });
}

export function useFavourites() {
  return useQuery({ queryKey: qk.favourites, queryFn: favouriteApi.list });
}

/**
 * Toggles a favourite with an optimistic update across every cached list and the detail view,
 * rolling back if the request fails.
 */
export function useToggleFavourite() {
  const qc = useQueryClient();

  const patch = (id: string, isFavourite: boolean) => {
    qc.setQueriesData<InfiniteData<Paginated<ExerciseSummary>>>({ queryKey: ['exercises', 'list'] }, (data) =>
      data
        ? {
            ...data,
            pages: data.pages.map((p) => ({ ...p, items: p.items.map((e) => (e.id === id ? { ...e, isFavourite } : e)) })),
          }
        : data,
    );
    qc.setQueryData<Exercise>(qk.exercise(id), (e) => (e ? { ...e, isFavourite } : e));
  };

  return useMutation({
    mutationFn: ({ id, isFavourite }: { id: string; isFavourite: boolean }) =>
      isFavourite ? favouriteApi.add(id) : favouriteApi.remove(id),
    onMutate: async ({ id, isFavourite }) => {
      await qc.cancelQueries({ queryKey: qk.exercisesAll });
      patch(id, isFavourite);
    },
    onError: (_e, { id, isFavourite }) => patch(id, !isFavourite),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.favourites });
      // The "favourites only" list must refetch; other lists already reflect the change.
      void qc.invalidateQueries({ queryKey: ['exercises', 'list'], predicate: (q) => (q.queryKey[2] as ExerciseFilters)?.favourites === true });
    },
  });
}

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { analyticsApi, calendarApi, goalApi, recordApi } from '../services/api';
import type { AnalyticsRange, GoalInput, GoalStatus, GoalUpdate } from '../types/api';
import { qk } from './queryKeys';

/* ───────────── Analytics ───────────── */

export function useWorkoutAnalytics(range: AnalyticsRange) {
  return useQuery({ queryKey: qk.workoutAnalytics(range), queryFn: () => analyticsApi.workouts(range), placeholderData: keepPreviousData, staleTime: 60_000 });
}

export function usePerformedExercises() {
  return useQuery({ queryKey: qk.performedExercises, queryFn: analyticsApi.exercises, staleTime: 60_000 });
}

export function useExerciseProgress(id: string, range: AnalyticsRange) {
  return useQuery({ queryKey: qk.exerciseProgress(id, range), queryFn: () => analyticsApi.exercise(id, range), placeholderData: keepPreviousData });
}

export function useWeightAnalytics() {
  return useQuery({ queryKey: qk.weightAnalytics, queryFn: analyticsApi.weight, staleTime: 60_000 });
}

/* ───────────── Personal records ───────────── */

export function useRecords() {
  return useQuery({ queryKey: qk.records, queryFn: recordApi.overview, staleTime: 60_000 });
}

export function useRecordHistory(exercise?: string) {
  return useInfiniteQuery({
    queryKey: qk.recordHistory(exercise),
    queryFn: ({ pageParam }) => recordApi.history(pageParam, 30, exercise),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
  });
}

/* ───────────── Goals ───────────── */

export function useGoals(status: GoalStatus | 'all' = 'all') {
  return useQuery({ queryKey: qk.goals(status), queryFn: () => goalApi.list(status) });
}

export function useGoal(id: string | undefined) {
  return useQuery({ queryKey: qk.goal(id ?? ''), queryFn: () => goalApi.get(id!), enabled: !!id });
}

/** Goals mirror into the profile (target weight, weekly goal, daily minutes), so refresh those too. */
function useGoalsChanged() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: qk.goalsAll }),
      qc.invalidateQueries({ queryKey: qk.me }),
      qc.invalidateQueries({ queryKey: qk.dashboard }),
      qc.invalidateQueries({ queryKey: qk.weightsAll }),
      qc.invalidateQueries({ queryKey: qk.analyticsAll }),
      qc.invalidateQueries({ queryKey: qk.calendarAll }),
    ]);
}

export function useSaveGoal() {
  const changed = useGoalsChanged();
  return useMutation({
    mutationFn: ({ id, create, update }: { id?: string; create?: GoalInput; update?: GoalUpdate }) => (id ? goalApi.update(id, update ?? {}) : goalApi.create(create!)),
    onSuccess: changed,
  });
}

export function useDeleteGoal() {
  const changed = useGoalsChanged();
  return useMutation({ mutationFn: goalApi.remove, onSuccess: changed });
}

/* ───────────── Calendar ───────────── */

export function useCalendar(month: string) {
  return useQuery({ queryKey: qk.calendar(month), queryFn: () => calendarApi.month(month), placeholderData: keepPreviousData });
}

/** Query keys derived from workout data: refresh after any session change. */
export const WORKOUT_DERIVED_KEYS = [qk.analyticsAll, qk.recordsAll, qk.goalsAll, qk.calendarAll];

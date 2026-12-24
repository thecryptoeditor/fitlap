import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionApi, workoutApi } from '../services/api';
import type { StartSessionInput, UpdateSessionInput, WorkoutInput, WorkoutSession } from '../types/api';
import { WORKOUT_DERIVED_KEYS } from './useProgress';
import { qk } from './queryKeys';

/* ───────────── Workout plans & templates ───────────── */

export function useWorkouts(template?: boolean) {
  return useQuery({ queryKey: qk.workouts(template), queryFn: () => workoutApi.list(template), select: (p) => p.items });
}

export function useWorkout(id: string | undefined) {
  return useQuery({ queryKey: qk.workout(id ?? ''), queryFn: () => workoutApi.get(id!), enabled: !!id });
}

export function useSaveWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: WorkoutInput }) => (id ? workoutApi.update(id, body) : workoutApi.create(body)),
    onSuccess: (w) => {
      qc.setQueryData(qk.workout(w.id), w);
      void qc.invalidateQueries({ queryKey: ['workouts', 'list'] });
    },
  });
}

export function useDeleteWorkout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: workoutApi.remove, onSuccess: () => qc.invalidateQueries({ queryKey: qk.workoutsAll }) });
}

export function useDuplicateWorkout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: workoutApi.duplicate, onSuccess: () => qc.invalidateQueries({ queryKey: qk.workoutsAll }) });
}

/* ───────────── Sessions ───────────── */

export function useActiveSession() {
  return useQuery({ queryKey: qk.activeSession, queryFn: sessionApi.active });
}

export function useSession(id: string) {
  return useQuery({ queryKey: qk.session(id), queryFn: () => sessionApi.get(id), enabled: !!id });
}

export function useSessionHistory(limit = 20) {
  return useInfiniteQuery({
    queryKey: [...qk.sessionHistory, limit],
    queryFn: ({ pageParam }) => sessionApi.history(pageParam, limit),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
  });
}

/** Anything that changes sessions also changes the dashboard totals and plan "last performed" dates. */
function useSessionCacheSync() {
  const qc = useQueryClient();
  return {
    put: (s: WorkoutSession) => qc.setQueryData(qk.session(s.id), s),
    refreshAll: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: qk.sessionsAll }),
        qc.invalidateQueries({ queryKey: qk.dashboard }),
        qc.invalidateQueries({ queryKey: qk.workoutsAll }),
        ...WORKOUT_DERIVED_KEYS.map((queryKey) => qc.invalidateQueries({ queryKey })),
      ]),
  };
}

export function useStartSession() {
  const sync = useSessionCacheSync();
  return useMutation({
    mutationFn: (body: StartSessionInput) => sessionApi.start(body),
    onSuccess: (s) => {
      sync.put(s);
      void sync.refreshAll();
    },
  });
}

export function useRepeatSession() {
  const sync = useSessionCacheSync();
  return useMutation({
    mutationFn: sessionApi.repeat,
    onSuccess: (s) => {
      sync.put(s);
      void sync.refreshAll();
    },
  });
}

/** Saves edits. `silent` autosaves of a live session skip the broad refetch. */
export function useUpdateSession() {
  const sync = useSessionCacheSync();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateSessionInput; silent?: boolean }) => sessionApi.update(id, body),
    onSuccess: (s, { silent }) => {
      sync.put(s);
      if (!silent) void sync.refreshAll();
    },
  });
}

export function useCompleteSession() {
  const sync = useSessionCacheSync();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; durationSeconds?: number; notes?: string }) => sessionApi.complete(id, body),
    onSuccess: ({ session }) => {
      sync.put(session);
      void sync.refreshAll();
    },
  });
}

export function useDeleteSession() {
  const qc = useQueryClient();
  const sync = useSessionCacheSync();
  return useMutation({
    mutationFn: sessionApi.remove,
    onSuccess: (_r, id) => {
      qc.removeQueries({ queryKey: qk.session(id) });
      void sync.refreshAll();
    },
  });
}

export function useSaveSessionAsTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name?: string }) => sessionApi.saveAsTemplate(id, name),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.workoutsAll }),
  });
}

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { weightApi } from '../services/api';
import type { WeightInput, WeightRange } from '../types/api';
import { qk } from './queryKeys';

export function useWeightStats(range: WeightRange, custom?: { from: Date; to: Date } | null) {
  const enabled = range !== 'custom' || !!custom;
  return useQuery({
    queryKey: qk.weightStats(range, custom?.from.toDateString(), custom?.to.toDateString()),
    queryFn: () => weightApi.stats(range, custom ?? undefined),
    enabled,
    // Keep the previous chart visible while switching ranges.
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useWeightHistory(limit = 30) {
  return useInfiniteQuery({
    queryKey: [...qk.weightHistory, limit],
    queryFn: ({ pageParam }) => weightApi.list(pageParam, limit),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasNextPage ? last.meta.page + 1 : undefined),
  });
}

export function useWeightRecord(id: string | undefined) {
  return useQuery({ queryKey: qk.weight(id ?? ''), queryFn: () => weightApi.get(id!), enabled: !!id });
}

/** Weight changes affect the profile (current/starting weight), the dashboard and every weight view. */
function useInvalidateWeights() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: qk.weightsAll }),
      qc.invalidateQueries({ queryKey: qk.me }),
      qc.invalidateQueries({ queryKey: qk.dashboard }),
      // Weight analytics and target-weight goals depend on weigh-ins.
      qc.invalidateQueries({ queryKey: qk.analyticsAll }),
      qc.invalidateQueries({ queryKey: qk.goalsAll }),
    ]);
}

export function useSaveWeight() {
  const invalidate = useInvalidateWeights();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: WeightInput }) => (id ? weightApi.update(id, body) : weightApi.create(body)),
    onSuccess: invalidate,
  });
}

export function useDeleteWeight() {
  const invalidate = useInvalidateWeights();
  return useMutation({ mutationFn: (id: string) => weightApi.remove(id), onSuccess: invalidate });
}

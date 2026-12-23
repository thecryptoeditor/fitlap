import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../services/api';
import { qk } from './queryKeys';

export function useDashboard() {
  return useQuery({ queryKey: qk.dashboard, queryFn: dashboardApi.get, staleTime: 30_000 });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../services/api';
import type { ProfileUpdate, User } from '../types/api';
import { qk } from './queryKeys';

export function useMe(enabled = true) {
  return useQuery({ queryKey: qk.me, queryFn: userApi.me, enabled, staleTime: 60_000 });
}

/** Current user (must be used inside the signed-in area). */
export function useUser(): User {
  const { data } = useMe();
  if (!data) throw new Error('useUser called before the profile loaded');
  return data;
}

export function useUnit() {
  return useMe().data?.preferences.unit ?? 'kg';
}

function useUserMutation<T>(fn: (arg: T) => Promise<User>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (user) => {
      qc.setQueryData(qk.me, user);
      void qc.invalidateQueries({ queryKey: qk.dashboard });
    },
  });
}

export const useUpdateProfile = () => useUserMutation((body: ProfileUpdate) => userApi.update(body));
export const useUploadAvatar = () => useUserMutation(userApi.uploadAvatar);
export const useRemoveAvatar = () => useUserMutation(() => userApi.removeAvatar());

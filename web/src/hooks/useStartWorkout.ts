import { useNavigate } from 'react-router';
import { ApiError, errorMessage } from '../api/client';
import type { StartSessionInput } from '../api/types';
import { useToast } from '../components/Toast';
import { useStartSession } from './useWorkouts';

/**
 * Starts a live workout and opens it. The API allows one live workout at a time,
 * so if one is already running we take you back to it instead.
 */
export function useStartWorkout() {
  const start = useStartSession();
  const navigate = useNavigate();
  const toast = useToast();
  return {
    isPending: start.isPending,
    start: (body: StartSessionInput = {}) =>
      start.mutate(body, {
        onSuccess: (s) => navigate(`/app/session/${s.id}`),
        onError: (e) => {
          const sessionId = e instanceof ApiError && e.code === 'SESSION_IN_PROGRESS' ? (e.details as unknown as { sessionId?: string } | undefined)?.sessionId : undefined;
          if (sessionId) {
            toast('You already have a workout going. Picking it back up.', 'info');
            navigate(`/app/session/${sessionId}`);
          } else toast(errorMessage(e), 'error');
        },
      }),
  };
}

import { Alert } from 'react-native';
import { ApiError } from '../../services/api/client';

/**
 * The API allows one live workout at a time and answers 409 SESSION_IN_PROGRESS otherwise.
 * Shows a "Resume" prompt for that case; returns false for any other error so the caller can toast it.
 */
export function alertIfSessionActive(error: unknown, onResume: (sessionId: string) => void): boolean {
  if (!(error instanceof ApiError) || error.code !== 'SESSION_IN_PROGRESS') return false;
  const sessionId = (error.details as unknown as { sessionId?: string } | undefined)?.sessionId;
  Alert.alert('Workout in progress', 'Finish or discard your current workout before starting another.', [
    { text: 'OK', style: 'cancel' },
    ...(sessionId ? [{ text: 'Resume', onPress: () => onResume(sessionId) }] : []),
  ]);
  return true;
}

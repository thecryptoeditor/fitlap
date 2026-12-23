import type { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ExerciseCategory } from '../../types/api';

export const CATEGORY_META: Record<ExerciseCategory, { label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  chest: { label: 'Chest', icon: 'weight-lifter' },
  back: { label: 'Back', icon: 'rowing' },
  shoulders: { label: 'Shoulders', icon: 'human-handsup' },
  biceps: { label: 'Biceps', icon: 'arm-flex' },
  triceps: { label: 'Triceps', icon: 'arm-flex-outline' },
  legs: { label: 'Legs', icon: 'run-fast' },
  abs: { label: 'Abs', icon: 'stomach' },
  cardio: { label: 'Cardio', icon: 'heart-pulse' },
  full_body: { label: 'Full Body', icon: 'human' },
};

import type { RecordType, WeightUnit } from '../types/api';
import { formatVolume, formatWeight } from './format';

export const RECORD_LABEL: Record<RecordType, string> = {
  max_weight: 'Heaviest weight',
  max_reps: 'Most reps',
  max_volume: 'Best volume',
  estimated_1rm: 'Est. 1-rep max',
};

/** "100 kg", "20 reps", "1,240 kg" for a record value (weights are kg). */
export function recordValue(type: RecordType, value: number, unit: WeightUnit): string {
  if (type === 'max_reps') return `${value} reps`;
  if (type === 'max_volume') return formatVolume(value, unit);
  return formatWeight(value, unit);
}

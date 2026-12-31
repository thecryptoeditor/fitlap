import { Link } from 'react-router';
import type { ExerciseCategory, WeightUnit } from '../api/types';
import { formatDuration, formatVolume, label, relativeDay } from '../utils/format';

export interface SessionLike {
  id: string;
  name: string;
  startedAt: string;
  durationSeconds: number;
  totalSets: number;
  totalVolumeKg: number;
  categories: ExerciseCategory[];
}

/** One finished workout in a list, linking to its detail page. */
export function SessionRow({ s, unit, index }: { s: SessionLike; unit: WeightUnit; index?: number }) {
  return (
    <Link to={`/app/history/${s.id}`} className="row">
      <span className="row__idx">{index != null ? String(index + 1).padStart(2, '0') : '—'}</span>
      <span style={{ display: 'grid', gap: 2, minWidth: 0 }}>
        <span className="row__title">{s.name}</span>
        <span className="row__meta">
          {relativeDay(s.startedAt)} · {s.categories.slice(0, 3).map(label).join(', ') || 'Workout'}
        </span>
      </span>
      <span className="row__stats num">
        <span>{formatDuration(s.durationSeconds)}</span>
        <span>{s.totalSets} sets</span>
        <span className="hide-sm">{formatVolume(s.totalVolumeKg, unit)}</span>
      </span>
    </Link>
  );
}

import type { ExerciseCategory, WeightUnit } from '../api/types';
import { formatDuration, formatVolume, longDate, relativeDay } from '../utils/format';
import { categoryIcon } from './exercise';
import { Icon } from './Icon';
import { CardLink } from './ui';

export interface SessionLike {
  id: string;
  name: string;
  startedAt: string;
  durationSeconds: number;
  totalSets: number;
  totalVolumeKg: number;
  categories: ExerciseCategory[];
  totalReps?: number;
  exerciseNames?: string[];
  exerciseCount?: number;
}

/** Workout history entry: date, name, exercises and totals. */
export function SessionCard({ session: s, unit }: { session: SessionLike; unit: WeightUnit }) {
  const day = relativeDay(s.startedAt);
  const date = longDate(s.startedAt);
  const stats = [
    { label: 'Duration', value: formatDuration(s.durationSeconds) },
    { label: 'Sets', value: String(s.totalSets) },
    ...(s.totalReps != null ? [{ label: 'Reps', value: String(s.totalReps) }] : []),
    { label: 'Volume', value: formatVolume(s.totalVolumeKg, unit) },
  ];
  return (
    <CardLink to={`/app/history/${s.id}`} className="session-card" label={`${s.name}, ${date}`}>
      <div className="row">
        <span className="icon-chip icon-chip--lg icon-chip--primary" style={{ width: 40, height: 40, borderRadius: 12 }}>
          <Icon name={categoryIcon(s.categories[0])} size={20} strokeWidth={1.9} />
        </span>
        <div className="grow">
          <div className="t-headline clip">{s.name}</div>
          <div className="t-footnote c2">{day === date ? day : `${day} · ${date}`}</div>
        </div>
      </div>
      {!!s.exerciseNames?.length && <p className="t-footnote c2 clamp2">{s.exerciseNames.join(' · ')}</p>}
      <div className="session-card__stats">
        {stats.map((x) => (
          <div key={x.label}>
            <div className="t-subhead w7 clip">{x.value}</div>
            <div className="t-caption c3">{x.label}</div>
          </div>
        ))}
      </div>
    </CardLink>
  );
}

/** Compact row used for recent activity on Home. */
export function ActivityCard({ session: s, unit }: { session: SessionLike; unit: WeightUnit }) {
  return (
    <CardLink to={`/app/history/${s.id}`} className="activity-card" label={`${s.name}, ${relativeDay(s.startedAt)}`}>
      <span className="icon-chip icon-chip--lg icon-chip--primary">
        <Icon name={categoryIcon(s.categories[0])} size={22} strokeWidth={1.9} />
      </span>
      <div className="grow">
        <div className="t-headline clip">{s.name}</div>
        <div className="t-footnote c2 clip">
          {relativeDay(s.startedAt)} · {formatDuration(s.durationSeconds)}
          {s.exerciseCount != null ? ` · ${s.exerciseCount} exercises` : ''}
        </div>
      </div>
      <div className="activity-card__right">
        <div className="t-subhead w7">{formatVolume(s.totalVolumeKg, unit)}</div>
        <div className="t-caption c3">{s.totalSets} sets</div>
      </div>
    </CardLink>
  );
}

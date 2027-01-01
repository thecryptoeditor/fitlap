import { Link } from 'react-router';
import type { BestWorkout, RecordType } from '../../api/types';
import { CategoryCode } from '../../components/exercise';
import { Empty, ErrorState, Loading, Stat } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useRecords } from '../../hooks/useProgress';
import { formatDuration, formatVolume, longDate, relativeDay } from '../../utils/format';
import { RECORD_LABEL, recordValue } from '../../utils/records';

const TYPES: RecordType[] = ['max_weight', 'max_reps', 'max_volume', 'estimated_1rm'];

export function RecordsPanel() {
  const unit = useUnit();
  const q = useRecords();
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const { summary: s, bestWorkouts: b, exercises } = q.data;

  const best: [string, BestWorkout | null, (w: BestWorkout) => string][] = [
    ['Most volume', b.mostVolume, (w) => formatVolume(w.totalVolumeKg, unit)],
    ['Longest', b.longest, (w) => formatDuration(w.durationSeconds)],
    ['Most sets', b.mostSets, (w) => `${w.totalSets} sets`],
  ];

  return (
    <div className="section" style={{ gap: 32 }}>
      <section className="sheet cols-4">
        <div className="cell">
          <Stat label="Personal records" value={s.personalRecords} />
        </div>
        <div className="cell">
          <Stat label="Current streak" value={s.currentDayStreak} unit="days" sub={`${s.currentWeekStreak} weeks in a row`} />
        </div>
        <div className="cell">
          <Stat label="Longest streak" value={s.longestDayStreak} unit="days" sub={`${s.longestWeekStreak} weeks best`} />
        </div>
        <div className="cell">
          <Stat label="Training since" value={s.firstWorkoutAt ? new Date(s.firstWorkoutAt).getFullYear() : '—'} sub={s.firstWorkoutAt ? longDate(s.firstWorkoutAt) : 'No workouts yet'} />
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Best workouts</h2>
        <div className="sheet cols-3">
          {best.map(([title, w, value]) =>
            w ? (
              <Link key={title} to={`/app/history/${w.id}`} className="cell cell--link">
                <span className="label signal">{title}</span>
                <span className="num" style={{ fontSize: 34, letterSpacing: '-0.05em' }}>
                  {value(w)}
                </span>
                <span style={{ fontWeight: 600 }}>{w.name}</span>
                <span className="muted" style={{ fontSize: 13 }}>
                  {longDate(w.startedAt)}
                </span>
              </Link>
            ) : (
              <div key={title} className="cell">
                <span className="label">{title}</span>
                <span className="muted">Nothing yet</span>
              </div>
            ),
          )}
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Bests by exercise</h2>
        {exercises.length ? (
          <div className="record-table" role="table">
            <div className="record-table__row record-table__head" role="row">
              <span className="label">Exercise</span>
              {TYPES.map((t) => (
                <span key={t} className="label">
                  {RECORD_LABEL[t]}
                </span>
              ))}
            </div>
            {exercises.map((e) => (
              <Link key={e.exerciseId} to={`/app/progress/exercise/${e.exerciseId}`} className="record-table__row" role="row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <CategoryCode category={e.category} size={30} />
                  <span style={{ minWidth: 0 }}>
                    <span className="row__title" style={{ display: 'block' }}>
                      {e.exerciseName}
                    </span>
                    <span className="row__meta">Last PR {relativeDay(e.lastAchievedAt).toLowerCase()}</span>
                  </span>
                </span>
                {TYPES.map((t) => (
                  <span key={t} className="num" data-label={RECORD_LABEL[t]}>
                    {e.records[t] ? recordValue(t, e.records[t]!.value, unit) : '—'}
                  </span>
                ))}
              </Link>
            ))}
          </div>
        ) : (
          <Empty title="No records yet">Finish a workout with weights or reps and your bests show up here.</Empty>
        )}
      </section>
    </div>
  );
}

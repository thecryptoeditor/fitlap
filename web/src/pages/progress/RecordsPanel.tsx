import type { BestWorkout, RecordType } from '../../api/types';
import { categoryIcon } from '../../components/exercise';
import { Icon } from '../../components/Icon';
import { Card, CardLink, EmptyState, ErrorState, SectionHeader, Skeleton, StatCard } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useRecords } from '../../hooks/useProgress';
import { formatDuration, formatVolume, longDate, relativeDay } from '../../utils/format';
import { RECORD_LABEL, recordValue } from '../../utils/records';

const TYPES: RecordType[] = ['max_weight', 'max_reps', 'max_volume', 'estimated_1rm'];

export function RecordsPanel() {
  const unit = useUnit();
  const q = useRecords();
  if (q.isLoading) return <Skeleton height={300} radius={20} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const { summary: s, bestWorkouts: b, exercises } = q.data;

  const best: [string, BestWorkout | null, (w: BestWorkout) => string, 'catBiceps' | 'clock' | 'layers'][] = [
    ['Most volume', b.mostVolume, (w) => formatVolume(w.totalVolumeKg, unit), 'catBiceps'],
    ['Longest', b.longest, (w) => formatDuration(w.durationSeconds), 'clock'],
    ['Most sets', b.mostSets, (w) => `${w.totalSets} sets`, 'layers'],
  ];

  return (
    <>
      <div className="grid-4">
        <StatCard icon="trophy" label="Records" value={s.personalRecords} caption="Personal bests" tint="warning" to="/app/progress/achievements" />
        <StatCard icon="flame" label="Day streak" value={s.currentDayStreak} unit="days" caption={`Best ${s.longestDayStreak} days`} />
        <StatCard icon="calendar" label="Week streak" value={s.currentWeekStreak} unit="wk" caption={`Best ${s.longestWeekStreak} weeks`} tint="success" />
        <StatCard icon="flag" label="Training since" value={s.firstWorkoutAt ? new Date(s.firstWorkoutAt).getFullYear() : '—'} caption={s.firstWorkoutAt ? longDate(s.firstWorkoutAt) : 'No workouts yet'} tint="accent" />
      </div>

      <section className="stack">
        <SectionHeader title="Best workouts" />
        <div className="grid-3">
          {best.map(([title, w, value, icon]) =>
            w ? (
              <CardLink key={title} to={`/app/history/${w.id}`} className="stack best-card">
                <span className="row" style={{ gap: 8 }}>
                  <span className="icon-chip icon-chip--primary">
                    <Icon name={icon} size={17} strokeWidth={2} />
                  </span>
                  <span className="t-footnote w6 c2">{title}</span>
                </span>
                <span className="t-title2">{value(w)}</span>
                <span className="t-footnote c2 clip">
                  {w.name} · {longDate(w.startedAt)}
                </span>
              </CardLink>
            ) : (
              <Card key={title} className="stack best-card">
                <span className="t-footnote w6 c2">{title}</span>
                <span className="t-subhead c3">Nothing yet</span>
              </Card>
            ),
          )}
        </div>
      </section>

      <section className="stack">
        <SectionHeader title="Bests by exercise" action="Achievements" to="/app/progress/achievements" />
        {exercises.length ? (
          <div className="card-grid">
            {exercises.map((e) => (
              <CardLink key={e.exerciseId} to={`/app/progress/exercise/${e.exerciseId}`} className="stack">
                <div className="row">
                  <span className="icon-chip icon-chip--primary" style={{ width: 36, height: 36, borderRadius: 11 }}>
                    <Icon name={categoryIcon(e.category)} size={18} strokeWidth={2} />
                  </span>
                  <div className="grow">
                    <div className="t-headline clip">{e.exerciseName}</div>
                    <div className="t-caption c3">Last PR {relativeDay(e.lastAchievedAt).toLowerCase()}</div>
                  </div>
                  <Icon name="chevronRight" size={18} className="c3" />
                </div>
                <div className="summary-card summary-card--flat">
                  {TYPES.map((t) => (
                    <div key={t}>
                      <div className="t-subhead w7 clip">{e.records[t] ? recordValue(t, e.records[t]!.value, unit) : '—'}</div>
                      <div className="t-caption c3 clip">{RECORD_LABEL[t]}</div>
                    </div>
                  ))}
                </div>
              </CardLink>
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState compact icon="trophy" title="No records yet" message="Finish a workout with weights or reps and your bests show up here." />
          </Card>
        )}
      </section>
    </>
  );
}

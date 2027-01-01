import { useState } from 'react';
import { Link } from 'react-router';
import { ANALYTICS_RANGES, type AnalyticsRange } from '../../api/types';
import { BarChart } from '../../components/charts/BarChart';
import { CategoryCode } from '../../components/exercise';
import { Empty, ErrorState, Loading, Meter, Segmented, Stat } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { usePerformedExercises, useWorkoutAnalytics } from '../../hooks/useProgress';
import { formatDuration, formatVolume, formatWeight, label, relativeDay, round } from '../../utils/format';

const RANGE_LABEL: Record<AnalyticsRange, string> = { '4w': '4 weeks', '12w': '12 weeks', '6m': '6 months', '1y': '1 year', all: 'All time' };

export function OverviewPanel() {
  const unit = useUnit();
  const [range, setRange] = useState<AnalyticsRange>('12w');
  const q = useWorkoutAnalytics(range);
  const exercises = usePerformedExercises();

  return (
    <div className="section" style={{ gap: 32 }}>
      <Segmented label="Range" value={range} onChange={setRange} options={ANALYTICS_RANGES.map((r) => ({ value: r, label: RANGE_LABEL[r] }))} />
      {q.isLoading ? (
        <Loading />
      ) : !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        (() => {
          const a = q.data;
          const useMonths = range === '1y' || range === 'all';
          const buckets = useMonths ? a.months : a.weeks;
          return (
            <>
              <section className="sheet cols-4">
                <div className="cell">
                  <Stat label="Workouts" value={a.totals.workouts} sub={`${round(a.averages.workoutsPerWeek, 1)} per week`} />
                </div>
                <div className="cell">
                  <Stat label="Time trained" value={formatDuration(a.totals.durationSeconds)} sub={`${formatDuration(a.averages.durationSecondsPerWorkout)} per workout`} />
                </div>
                <div className="cell">
                  <Stat label="Volume" value={formatVolume(a.totals.volumeKg, unit)} sub={`${formatVolume(a.averages.volumeKgPerWorkout, unit)} per workout`} />
                </div>
                <div className="cell">
                  <Stat label="Sets / reps" value={a.totals.sets} sub={`${a.totals.reps.toLocaleString()} reps`} />
                </div>
              </section>

              <section className="sheet cols-3">
                <div className="cell span-2">
                  <div className="cell__head">
                    <span className="label">
                      <span className="idx">01 / </span>Workouts per {useMonths ? 'month' : 'week'}
                    </span>
                    {!useMonths && <span className="label">Dashed line: weekly goal</span>}
                  </div>
                  {a.totals.workouts ? (
                    <BarChart bars={buckets.map((b) => ({ label: b.label, value: b.workouts, hot: !useMonths && b.workouts >= a.consistency.weeklyGoal }))} goal={useMonths ? null : a.consistency.weeklyGoal} />
                  ) : (
                    <Empty title="No workouts in this range">Pick a longer range or go train.</Empty>
                  )}
                </div>
                <div className="cell">
                  <span className="label">
                    <span className="idx">02 / </span>Consistency
                  </span>
                  <Stat label="Weeks trained" value={`${a.consistency.percent}%`} sub={`${a.consistency.activeWeeks} of ${a.consistency.weeks} weeks`} xl />
                  <Meter percent={a.consistency.percent} label="Consistency" />
                  <div className="kv">
                    <span>Weeks meeting goal</span>
                    <b className="num">{a.consistency.weeksMeetingGoal}</b>
                    <span>Current day streak</span>
                    <b className="num">{a.consistency.currentDayStreak}</b>
                    <span>Longest day streak</span>
                    <b className="num">{a.consistency.longestDayStreak}</b>
                    <span>Current week streak</span>
                    <b className="num">{a.consistency.currentWeekStreak}</b>
                  </div>
                </div>
              </section>

              <section className="sheet cols-2">
                <div className="cell">
                  <span className="label">
                    <span className="idx">03 / </span>Muscle groups by sets
                  </span>
                  {a.muscleGroups.length ? (
                    <div style={{ display: 'grid', gap: 14 }}>
                      {a.muscleGroups.map((m) => (
                        <div key={m.category} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 64px', gap: 12, alignItems: 'center' }}>
                          <span>{label(m.category)}</span>
                          <Meter percent={m.percent} label={label(m.category)} />
                          <span className="num muted" style={{ textAlign: 'right', fontSize: 13 }}>
                            {m.sets} sets
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">Nothing yet.</p>
                  )}
                </div>
                <div className="cell">
                  <span className="label">
                    <span className="idx">04 / </span>Favourite days
                  </span>
                  <BarChart height={180} bars={a.weekdays.map((d) => ({ label: d.label, value: d.workouts, hot: d.workouts === Math.max(...a.weekdays.map((x) => x.workouts)) && d.workouts > 0 }))} />
                </div>
              </section>
            </>
          );
        })()
      )}

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Exercise progress</h2>
          <span className="label">Pick one to see its trend</span>
        </div>
        {exercises.data?.length ? (
          <div className="rows">
            {exercises.data.map((e) => (
              <Link key={e.exerciseId} to={`/app/progress/exercise/${e.exerciseId}`} className="row">
                <CategoryCode category={e.category} size={34} />
                <span style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                  <span className="row__title">{e.name}</span>
                  <span className="row__meta">
                    {e.sessions} sessions · {e.sets} sets · last {relativeDay(e.lastPerformedAt).toLowerCase()}
                  </span>
                </span>
                <span className="num">{e.maxWeightKg ? formatWeight(e.maxWeightKg, unit) : '—'}</span>
              </Link>
            ))}
          </div>
        ) : exercises.isLoading ? (
          <Loading />
        ) : (
          <Empty title="No exercises logged yet">Once you train, each exercise gets its own progress chart.</Empty>
        )}
      </section>
    </div>
  );
}

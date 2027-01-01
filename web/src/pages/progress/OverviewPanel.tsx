import { useState } from 'react';
import type { AnalyticsRange, WeightUnit, WorkoutAnalytics } from '../../api/types';
import { BarChart } from '../../components/charts/BarChart';
import { CATEGORY_META, categoryIcon } from '../../components/exercise';
import { Icon, type IconName } from '../../components/Icon';
import { ButtonLink, Card, CardLink, EmptyState, ErrorState, ProgressBar, SectionHeader, SegmentedControl, Skeleton, StatCard } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { usePerformedExercises, useWorkoutAnalytics } from '../../hooks/useProgress';
import { formatDuration, formatVolume, kgToUnit, relativeDay, weightValue } from '../../utils/format';

const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: '4w', label: '4W' },
  { value: '12w', label: '12W' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1Y' },
  { value: 'all', label: 'All' },
];

type Metric = 'workouts' | 'duration' | 'volume' | 'sets';

/** The app calls this panel Analytics. */
export function OverviewPanel() {
  const unit = useUnit();
  const [range, setRange] = useState<AnalyticsRange>('12w');
  const q = useWorkoutAnalytics(range);

  return (
    <>
      <SegmentedControl label="Range" options={RANGES} value={range} onChange={setRange} />
      {q.isLoading ? (
        <>
          <Skeleton height={240} radius={20} />
          <Skeleton height={200} radius={20} />
        </>
      ) : !q.data ? (
        <Card>
          <ErrorState compact error={q.error} onRetry={() => void q.refetch()} />
        </Card>
      ) : q.data.totals.workouts === 0 ? (
        <Card>
          <EmptyState
            compact
            icon="chart"
            title="No workouts in this period"
            message="Finish or log workouts to see frequency, volume and muscle-group analytics."
            action={
              <ButtonLink to="/app/train" size="md">
                Go to workouts
              </ButtonLink>
            }
          />
        </Card>
      ) : (
        (() => {
          const a = q.data;
          return (
            <>
              <div className="grid-4">
                <StatCard icon="dumbbell" label="Workouts" value={a.totals.workouts} caption={`${a.averages.workoutsPerWeek}/week · ${a.averages.workoutsPerMonth}/month`} />
                <StatCard icon="clock" label="Time" value={formatDuration(a.totals.durationSeconds)} caption={`${formatDuration(a.averages.durationSecondsPerWorkout)} avg`} tint="success" />
                <StatCard icon="scale" label="Volume" value={formatVolume(a.totals.volumeKg, unit).split(' ')[0]} unit={unit} caption={`${formatVolume(a.averages.volumeKgPerWorkout, unit)} avg`} tint="accent" />
                <StatCard icon="layers" label="Sets · Reps" value={a.totals.sets} unit={`· ${a.totals.reps}`} caption="Completed" tint="warning" />
              </div>
              <div className="split">
                <TrendCard data={a} unit={unit} />
                <ConsistencyCard data={a} />
              </div>
              <div className="split">
                <MuscleGroups data={a} />
                <Card className="stack">
                  <div>
                    <h3 className="t-headline">Training days</h3>
                    <p className="t-footnote c2">Workouts by day of the week</p>
                  </div>
                  <BarChart height={170} bars={a.weekdays.map((d) => ({ label: d.label.charAt(0), value: d.workouts }))} format={(v) => `${v}`} />
                </Card>
              </div>
            </>
          );
        })()
      )}
      <ExerciseList unit={unit} />
    </>
  );
}

/** Workouts, time, volume or sets per week (per month for long ranges). */
function TrendCard({ data, unit }: { data: WorkoutAnalytics; unit: WeightUnit }) {
  const [metric, setMetric] = useState<Metric>('workouts');
  const monthly = data.weeks.length > 16;
  const buckets = monthly ? data.months : data.weeks;
  const value = (b: (typeof buckets)[number]) => (metric === 'workouts' ? b.workouts : metric === 'duration' ? Math.round(b.durationSeconds / 60) : metric === 'volume' ? Math.round(kgToUnit(b.volumeKg, unit)) : b.sets);
  const format = (v: number) => (metric === 'workouts' ? `${v}` : metric === 'duration' ? `${v}m` : metric === 'volume' ? `${v.toLocaleString()}` : `${v}`);
  return (
    <Card className="stack">
      <div>
        <h3 className="t-headline">{monthly ? 'Per month' : 'Per week'}</h3>
        <p className="t-footnote c2">Hover a bar for its value</p>
      </div>
      <SegmentedControl
        label="Metric"
        value={metric}
        onChange={setMetric}
        options={[
          { value: 'workouts', label: 'Workouts' },
          { value: 'duration', label: 'Time' },
          { value: 'volume', label: 'Volume' },
          { value: 'sets', label: 'Sets' },
        ]}
      />
      <BarChart
        height={190}
        bars={buckets.map((b, i) => ({ label: monthly ? b.label : (b.label.split(' ')[1] ?? b.label), value: value(b), hot: i === buckets.length - 1 }))}
        goal={metric === 'workouts' && !monthly ? data.consistency.weeklyGoal : null}
        format={format}
      />
      {metric === 'workouts' && !monthly && <p className="t-caption c3">Dashed line: weekly goal of {data.consistency.weeklyGoal}</p>}
    </Card>
  );
}

function ConsistencyCard({ data }: { data: WorkoutAnalytics }) {
  const c = data.consistency;
  const tiles: { label: string; value: string; icon: IconName; color: string }[] = [
    { label: 'Current streak', value: `${c.currentWeekStreak} wk`, icon: 'flame', color: 'var(--streak)' },
    { label: 'Longest streak', value: `${c.longestWeekStreak} wk`, icon: 'trophy', color: 'var(--warning)' },
    { label: 'Day streak', value: `${c.currentDayStreak} d`, icon: 'calendar', color: 'var(--success)' },
  ];
  return (
    <Card className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3 className="t-headline">Consistency</h3>
        <span className="t-headline w8 c-primary">{c.percent}%</span>
      </div>
      <ProgressBar progress={c.percent} label="Consistency" />
      <p className="t-footnote c2">
        Trained in {c.activeWeeks} of {c.weeks} weeks · hit your goal of {c.weeklyGoal}/week in {c.weeksMeetingGoal}
      </p>
      <div className="tiles-3">
        {tiles.map((t) => (
          <div key={t.label} className="mini-tile">
            <Icon name={t.icon} size={18} strokeWidth={2} style={{ color: t.color }} />
            <span className="t-headline w8">{t.value}</span>
            <span className="t-caption c3 clip">{t.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function MuscleGroups({ data }: { data: WorkoutAnalytics }) {
  const top = data.muscleGroups;
  return (
    <Card className="stack" style={{ gap: 14 }}>
      <div>
        <h3 className="t-headline">Most trained muscle groups</h3>
        <p className="t-footnote c2">Share of completed sets</p>
      </div>
      {top.map((m) => (
        <div key={m.category} className="stack" style={{ gap: 6 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="row" style={{ gap: 6 }}>
              <Icon name={CATEGORY_META[m.category].icon} size={16} strokeWidth={2} style={{ color: CATEGORY_META[m.category].gradient[0] }} />
              <span className="t-subhead w6">{CATEGORY_META[m.category].label}</span>
            </span>
            <span className="t-caption c2">
              {m.sets} sets · {m.sessions} workouts · {m.percent}%
            </span>
          </div>
          <div className="progress-bar" style={{ height: 6 }}>
            <span className="progress-bar__fill" style={{ width: `${(m.sets / (top[0]?.sets || 1)) * 100}%`, background: CATEGORY_META[m.category].gradient[0] }} />
          </div>
        </div>
      ))}
    </Card>
  );
}

/** Exercises performed, each opening its progression page. */
function ExerciseList({ unit }: { unit: WeightUnit }) {
  const { data, isLoading } = usePerformedExercises();
  if (isLoading || !data?.length) return null;
  return (
    <section className="stack">
      <SectionHeader title="Exercise progress" />
      <div className="card-grid">
        {data.slice(0, 12).map((e) => (
          <CardLink key={e.exerciseId} to={`/app/progress/exercise/${e.exerciseId}`} className="activity-card" label={`${e.name} progress`}>
            <span className="icon-chip icon-chip--primary" style={{ width: 36, height: 36, borderRadius: 11 }}>
              <Icon name={categoryIcon(e.category)} size={18} strokeWidth={2} />
            </span>
            <div className="grow">
              <div className="t-subhead w7 clip">{e.name}</div>
              <div className="t-caption c3">
                {e.sessions} workouts · last {relativeDay(e.lastPerformedAt).toLowerCase()}
              </div>
            </div>
            {e.maxWeightKg != null && (
              <span className="t-subhead w7">
                {weightValue(e.maxWeightKg, unit)} {unit}
              </span>
            )}
          </CardLink>
        ))}
      </div>
    </section>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { Dashboard as DashboardData, RecordType, WeightUnit } from '../api/types';
import { BarChart } from '../components/charts/BarChart';
import { LineChart } from '../components/charts/LineChart';
import { Icon } from '../components/Icon';
import { ActivityCard } from '../components/SessionCard';
import { Avatar, Button, Card, CardLink, EmptyState, ErrorState, ProgressBar, ProgressRing, SectionHeader, Skeleton, StatCard } from '../components/ui';
import { WeightDialog } from '../components/WeightDialog';
import { useDashboard } from '../hooks/useDashboard';
import { useStartWorkout } from '../hooks/useStartWorkout';
import { useActiveSession } from '../hooks/useWorkouts';
import { firstName, formatDuration, formatVolume, formatWeightDelta, greeting, kgToUnit, label, relativeDay, round, shortDate, weightValue } from '../utils/format';
import { recordValue } from '../utils/records';

export function Dashboard() {
  const { data, error, refetch } = useDashboard();
  const [logWeight, setLogWeight] = useState(false);

  if (!data) return error ? <ErrorState error={error} onRetry={() => void refetch()} /> : <HomeSkeleton />;

  const unit = data.user.unit;
  return (
    <div className="screen home">
      <header className="home__head">
        <div className="grow">
          <p className="t-subhead c2">{greeting()},</p>
          <h1 className="t-title1 clip">{firstName(data.user.name)} 👋</h1>
        </div>
        <Link to="/app/profile" aria-label="Open profile" className="home__avatar">
          <Avatar name={data.user.name} size={46} />
        </Link>
      </header>

      <div className="home__grid">
        <div className="stack stack--lg">
          <WeightCard data={data} unit={unit} onLog={() => setLogWeight(true)} />
          <QuickActions onLogWeight={() => setLogWeight(true)} />
          <div className="grid-4 home__stats">
            <StatCard
              icon="calendar"
              label="This week"
              value={data.week.workouts}
              unit={`/ ${data.week.goal}`}
              caption={data.week.workouts >= data.week.goal ? 'Weekly goal reached 🎉' : `${data.week.goal - data.week.workouts} to go`}
              captionTone={data.week.workouts >= data.week.goal ? 'success' : undefined}
            />
            <StatCard icon="scale" label="Volume" value={formatVolume(data.totals.volumeKg, unit).split(' ')[0]} unit={unit} caption="Total lifted" tint="accent" />
            <StatCard icon="dumbbell" label="Workouts" value={data.totals.workouts} caption={`${formatDuration(data.totals.durationSeconds)} trained`} tint="success" to="/app/history" />
            <StatCard icon="trophy" label="Records" value={data.totals.personalRecords} caption="Personal bests" tint="warning" to="/app/progress?tab=records" />
          </div>
          <WeeklyActivity data={data} />
        </div>

        <div className="stack stack--lg">
          <DailyGoals data={data} />
          <RecentRecords data={data} unit={unit} />
          <RecentActivity data={data} unit={unit} />
        </div>
      </div>

      {logWeight && <WeightDialog unit={unit} onClose={() => setLogWeight(false)} />}
    </div>
  );
}

function WeightCard({ data, unit, onLog }: { data: DashboardData; unit: WeightUnit; onLog: () => void }) {
  const w = data.weight;
  const trend = useMemo(() => w.trend.map((p) => ({ label: shortDate(p.date), value: round(kgToUnit(p.weightKg, unit), 1) })), [w.trend, unit]);

  if (w.currentKg == null) {
    return (
      <Card>
        <EmptyState
          compact
          icon="scale"
          title="Track your weight"
          message="Add your current and target weight to see your progress here."
          action={
            <Button size="md" onClick={onLog}>
              Get started
            </Button>
          }
        />
      </Card>
    );
  }

  const diff = w.differenceKg;
  const reached = diff != null && Math.abs(diff) < 0.05;
  const diffText = diff == null ? 'Set a target weight' : reached ? 'Target reached!' : `${formatWeightDelta(-diff, unit).replace(/^[+−-]/, '')} to ${diff > 0 ? 'lose' : 'gain'}`;
  const down = (w.change30dKg ?? 0) <= 0;

  return (
    <CardLink to="/app/progress?tab=weight" label="Weight progress" className="weight-card">
      <div className="row">
        <div className="grow">
          <span className="t-overline">Current weight</span>
          <div className="weight-card__value">
            <span className="t-metric">{weightValue(w.currentKg, unit)}</span>
            <span className="t-headline c2">{unit}</span>
          </div>
          <div className="row" style={{ gap: 10, marginTop: 6 }}>
            {w.change30dKg != null && (
              <span className={`pill pill--${down ? 'success' : 'warning'}`}>
                <Icon name={down ? 'trendDown' : 'trendUp'} size={14} strokeWidth={2.2} />
                {formatWeightDelta(w.change30dKg, unit)} · 30d
              </span>
            )}
            {w.bmi != null && <span className="t-caption c2">BMI {w.bmi}</span>}
          </div>
        </div>
        {w.progressPercent != null && (
          <ProgressRing progress={w.progressPercent} size={78} stroke={8} label="Progress to target weight">
            <span className="t-headline w8">{w.progressPercent}%</span>
          </ProgressRing>
        )}
      </div>
      <div className="weight-card__chart">
        <LineChart
          height={170}
          points={trend}
          target={w.targetKg != null ? round(kgToUnit(w.targetKg, unit), 1) : null}
          targetLabel={w.targetKg != null ? `Target ${weightValue(w.targetKg, unit)}` : undefined}
          format={(v) => v.toFixed(1)}
          emptyMessage="Log weight to see your trend"
        />
      </div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="t-footnote c2">
          Target <b className="w7" style={{ color: 'var(--text)' }}>{w.targetKg != null ? `${weightValue(w.targetKg, unit)} ${unit}` : '—'}</b>
        </span>
        <span className={`t-footnote w7 ${reached ? 'c-success' : 'c-primary'}`}>{diffText}</span>
      </div>
    </CardLink>
  );
}

function QuickActions({ onLogWeight }: { onLogWeight: () => void }) {
  const active = useActiveSession().data;
  const start = useStartWorkout();
  return (
    <div className="grid-2">
      {active ? (
        <Link to={`/app/session/${active.id}`} className="quick quick--primary">
          <Icon name="playFill" size={20} />
          Resume workout
        </Link>
      ) : (
        <button type="button" className="quick quick--primary" onClick={() => start.start({ name: 'Quick Workout' })} disabled={start.isPending}>
          {start.isPending ? <span className="spinner" /> : <Icon name="addCircle" size={22} strokeWidth={2} />}
          Start workout
        </button>
      )}
      <button type="button" className="quick" onClick={onLogWeight}>
        <Icon name="scale" size={22} strokeWidth={2} />
        Log weight
      </button>
    </div>
  );
}

function WeeklyActivity({ data }: { data: DashboardData }) {
  const todayKey = new Date().toLocaleDateString('en-CA');
  const bars = data.week.days.map((d) => ({ label: d.label.charAt(0), value: Math.round(d.durationSeconds / 60), hot: d.date === todayKey }));
  const activeDays = data.week.days.filter((d) => d.workouts > 0).length;
  return (
    <Card>
      <div className="card-head">
        <div>
          <h3 className="t-headline">Weekly activity</h3>
          <p className="t-footnote c2">
            {activeDays} active {activeDays === 1 ? 'day' : 'days'} · {formatDuration(data.week.durationSeconds)}
          </p>
        </div>
        <Icon name="flame" size={24} strokeWidth={1.9} style={{ color: 'var(--streak)' }} />
      </div>
      <BarChart bars={bars} height={170} format={(v) => `${v}m`} emptyMessage="No workouts this week yet" />
    </Card>
  );
}

function DailyGoals({ data }: { data: DashboardData }) {
  const done = data.dailyGoals.filter((g) => g.current >= g.target).length;
  return (
    <section className="stack">
      <SectionHeader title="Today's goals" action="Manage" to="/app/progress?tab=goals" />
      <Card className="stack goals-card">
        <p className="t-footnote c2">
          {done} of {data.dailyGoals.length} completed
        </p>
        {data.dailyGoals.map((g) => {
          const complete = g.current >= g.target;
          return (
            <div key={g.key} className="goal-row">
              <Icon name={complete ? 'checkCircle' : 'circle'} size={22} strokeWidth={2} className={complete ? 'c-success' : 'c3'} />
              <div className="grow">
                <div className="goal-row__text">
                  <span className="t-subhead w6">{g.label}</span>
                  {g.unit && (
                    <span className="t-caption c2">
                      {round(g.current, 0)}/{g.target} {g.unit}
                    </span>
                  )}
                </div>
                {g.target > 1 && <ProgressBar progress={(g.current / g.target) * 100} height={6} tone={complete ? 'success' : 'primary'} label={g.label} />}
              </div>
            </div>
          );
        })}
      </Card>
    </section>
  );
}

function RecentRecords({ data, unit }: { data: DashboardData; unit: WeightUnit }) {
  if (!data.recentRecords.length) return null;
  return (
    <section className="stack">
      <SectionHeader title="New records" action="See all" to="/app/progress?tab=records" />
      <div className="list-group__box">
        {data.recentRecords.slice(0, 4).map((r) => (
          <div key={r.id} className="list-row">
            <span className="icon-chip icon-chip--sm icon-chip--warning">
              <Icon name="trophy" size={16} strokeWidth={2} />
            </span>
            <span className="list-row__body">
              <span className="list-row__text">
                <span className="t-callout clip">{r.exerciseName}</span>
                <span className="t-caption c3">
                  {label(r.type)} · {relativeDay(r.achievedAt)}
                </span>
              </span>
              <span className="t-subhead w7 c-primary">{recordValue(r.type as RecordType, r.value, unit)}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function RecentActivity({ data, unit }: { data: DashboardData; unit: WeightUnit }) {
  const start = useStartWorkout();
  return (
    <section className="stack">
      <SectionHeader title="Recent activity" action={data.recentActivities.length ? 'See all' : undefined} to="/app/history" />
      {data.recentActivities.length === 0 ? (
        <Card>
          <EmptyState
            compact
            icon="dumbbell"
            title="No workouts yet"
            message="Your completed workouts will appear here."
            action={
              <Button size="md" onClick={() => start.start({ name: 'Quick Workout' })}>
                Start a workout
              </Button>
            }
          />
        </Card>
      ) : (
        data.recentActivities.map((a) => <ActivityCard key={a.id} session={a} unit={unit} />)
      )}
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="screen">
      <div className="row">
        <div className="grow stack" style={{ gap: 8 }}>
          <Skeleton width={120} height={14} />
          <Skeleton width={180} height={28} />
        </div>
        <Skeleton width={46} height={46} radius={23} />
      </div>
      <Skeleton height={280} radius={20} />
      <div className="grid-2">
        <Skeleton height={56} radius={16} />
        <Skeleton height={56} radius={16} />
      </div>
      <div className="grid-2">
        <Skeleton height={118} radius={20} />
        <Skeleton height={118} radius={20} />
      </div>
    </div>
  );
}

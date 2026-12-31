import { useState } from 'react';
import { Link } from 'react-router';
import { BarChart } from '../components/charts/BarChart';
import { LineChart } from '../components/charts/LineChart';
import { SessionRow } from '../components/SessionRow';
import { Button, ButtonLink, Empty, ErrorState, Loading, Meter, PageHead, Stat } from '../components/ui';
import { WeightDialog } from '../components/WeightDialog';
import { useDashboard } from '../hooks/useDashboard';
import { useStartWorkout } from '../hooks/useStartWorkout';
import { useActiveSession } from '../hooks/useWorkouts';
import { firstName, formatDuration, formatVolume, formatWeightDelta, greeting, kgToUnit, label, relativeDay, round, shortDate, weightValue } from '../utils/format';
import { recordValue } from '../utils/records';
import type { RecordType } from '../api/types';

const today = () => new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

export function Dashboard() {
  const { data, error, refetch } = useDashboard();
  const active = useActiveSession().data;
  const start = useStartWorkout();
  const [logWeight, setLogWeight] = useState(false);

  if (!data) return error ? <div className="page"><ErrorState error={error} onRetry={() => void refetch()} /></div> : <Loading />;

  const unit = data.user.unit;
  const { week, today: t, weight } = data;
  const activeGoal = data.dailyGoals.find((g) => g.key === 'active_minutes');
  const todayKey = new Date().toLocaleDateString('en-CA');

  return (
    <div className="page">
      <PageHead
        index="01"
        kicker={`Today · ${today()}`}
        title={
          <>
            {greeting()},
            <br />
            <span className="signal">{firstName(data.user.name)}.</span>
          </>
        }
        actions={
          <>
            <Button onClick={() => setLogWeight(true)} icon="scale">
              Log weight
            </Button>
            {active ? (
              <ButtonLink to={`/app/session/${active.id}`} variant="primary" arrow>
                Resume workout
              </ButtonLink>
            ) : (
              <Button variant="primary" icon="play" loading={start.isPending} onClick={() => start.start()}>
                Start workout
              </Button>
            )}
          </>
        }
      />

      <section className="sheet cols-4">
        <div className="cell">
          <Stat label="Active today" value={t.activeMinutes} unit="min" sub={activeGoal ? `Goal ${activeGoal.target} ${activeGoal.unit}` : undefined} />
          {activeGoal && <Meter percent={(activeGoal.current / (activeGoal.target || 1)) * 100} ok={activeGoal.current >= activeGoal.target} label="Daily activity" />}
        </div>
        <div className="cell">
          <Stat label="This week" value={`${week.workouts}/${week.goal}`} unit="workouts" sub={week.workouts >= week.goal ? 'Weekly goal hit' : `${week.goal - week.workouts} to go`} />
          <Meter percent={(week.workouts / (week.goal || 1)) * 100} ok={week.workouts >= week.goal} label="Weekly workouts" />
        </div>
        <div className="cell">
          <Stat label="Week volume" value={formatVolume(week.volumeKg, unit).replace(` ${unit}`, '')} unit={unit} sub={`${week.sets} sets · ${formatDuration(week.durationSeconds)}`} />
        </div>
        <Link to="/app/progress?tab=weight" className="cell cell--link">
          <Stat
            label="Body weight"
            value={weightValue(weight.currentKg, unit)}
            unit={weight.currentKg != null ? unit : undefined}
            sub={weight.change30dKg != null ? `${formatWeightDelta(weight.change30dKg, unit)} in 30 days` : 'Log your first weigh-in'}
          />
          {weight.progressPercent != null && <Meter percent={weight.progressPercent} label="Progress to target weight" />}
        </Link>
      </section>

      <section className="sheet cols-3">
        <div className="cell span-2">
          <div className="cell__head">
            <span className="label">
              <span className="idx">02 / </span>This week, minutes trained
            </span>
            <span className="label">{week.workouts} sessions</span>
          </div>
          <BarChart bars={week.days.map((d) => ({ label: d.label, value: Math.round(d.durationSeconds / 60), hot: d.date === todayKey }))} format={(v) => `${v}m`} />
        </div>
        <div className="cell">
          <div className="cell__head">
            <span className="label">
              <span className="idx">03 / </span>Daily goals
            </span>
          </div>
          {data.dailyGoals.length ? (
            <div style={{ display: 'grid', gap: 18 }}>
              {data.dailyGoals.map((g) => (
                <div key={g.key} style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span>{g.label}</span>
                    <span className="num muted">
                      {round(g.current, 0)}/{g.target} {g.unit}
                    </span>
                  </div>
                  <Meter percent={(g.current / (g.target || 1)) * 100} ok={g.current >= g.target} label={g.label} />
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No daily goals yet.</p>
          )}
          <Link to="/app/progress?tab=goals" className="link" style={{ marginTop: 'auto', justifySelf: 'start' }}>
            Manage goals
          </Link>
        </div>
      </section>

      <section className="sheet cols-2">
        <div className="cell">
          <div className="cell__head">
            <span className="label">
              <span className="idx">04 / </span>Weight trend
            </span>
            <Link to="/app/progress?tab=weight" className="label link">
              Details
            </Link>
          </div>
          {weight.trend.length > 1 ? (
            <LineChart
              height={200}
              points={weight.trend.map((p) => ({ label: shortDate(p.date), value: round(kgToUnit(p.weightKg, unit), 1) }))}
              target={weight.targetKg != null ? round(kgToUnit(weight.targetKg, unit), 1) : null}
              format={(v) => `${round(v, 1)}`}
            />
          ) : (
            <Empty title="Not enough weigh-ins yet" action={<Button size="sm" icon="plus" onClick={() => setLogWeight(true)}>Log weight</Button>}>
              Log your weight a couple of times to see the trend.
            </Empty>
          )}
        </div>
        <div className="cell">
          <div className="cell__head">
            <span className="label">
              <span className="idx">05 / </span>Recent records
            </span>
            <Link to="/app/progress?tab=records" className="label link">
              All records
            </Link>
          </div>
          {data.recentRecords.length ? (
            <div className="rows">
              {data.recentRecords.slice(0, 5).map((r) => (
                <div key={r.id} className="row" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                  <span style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                    <span className="row__title">{r.exerciseName}</span>
                    <span className="row__meta">
                      {label(r.type)} · {relativeDay(r.achievedAt)}
                    </span>
                  </span>
                  <span className="tag tag--signal">{recordValue(r.type as RecordType, r.value, unit)}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="No records yet">Finish a workout and your bests show up here.</Empty>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Recent activity</h2>
          <Link to="/app/history" className="label link">
            Full history
          </Link>
        </div>
        {data.recentActivities.length ? (
          <div className="rows">
            {data.recentActivities.map((s, i) => (
              <SessionRow key={s.id} s={s} unit={unit} index={i} />
            ))}
          </div>
        ) : (
          <Empty
            title="Nothing logged yet"
            action={
              <Button variant="primary" icon="play" onClick={() => start.start()}>
                Start your first workout
              </Button>
            }
          >
            Your workouts will line up here once you finish one.
          </Empty>
        )}
      </section>

      <section className="sheet cols-4">
        <div className="cell cell--tight">
          <Stat label="All-time workouts" value={data.totals.workouts} />
        </div>
        <div className="cell cell--tight">
          <Stat label="Time trained" value={formatDuration(data.totals.durationSeconds)} />
        </div>
        <div className="cell cell--tight">
          <Stat label="Total lifted" value={formatVolume(data.totals.volumeKg, unit)} />
        </div>
        <div className="cell cell--tight">
          <Stat label="Personal records" value={data.totals.personalRecords} />
        </div>
      </section>

      {logWeight && <WeightDialog unit={unit} onClose={() => setLogWeight(false)} />}
    </div>
  );
}

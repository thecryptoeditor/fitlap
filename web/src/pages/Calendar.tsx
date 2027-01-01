import { useMemo, useState } from 'react';
import { categoryIcon } from '../components/exercise';
import { Icon } from '../components/Icon';
import { Card, CardLink, EmptyState, ErrorState, IconButton, LoadingState, Screen, StatCard } from '../components/ui';
import { useCalendar } from '../hooks/useProgress';
import { useUnit } from '../hooks/useProfile';
import { formatDuration, formatVolume, label } from '../utils/format';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export function Calendar() {
  const unit = useUnit();
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const key = monthKey(cursor);
  const q = useCalendar(key);
  const todayKey = new Date().toLocaleDateString('en-CA');
  const isCurrent = key === monthKey(new Date());
  const [selected, setSelected] = useState<string | null>(null);

  // Monday-first grid with blanks before the 1st.
  const cells = useMemo(() => {
    const first = new Date(cursor);
    const lead = (first.getDay() + 6) % 7;
    const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const filled = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${key}-${String(i + 1).padStart(2, '0')}`)];
    // Pad the last week so the grid ends on a Sunday.
    return [...filled, ...Array<null>((7 - (filled.length % 7)) % 7).fill(null)];
  }, [cursor, key]);

  const byDate = new Map(q.data?.days.map((d) => [d.date, d.workouts]));
  const shift = (n: number) => {
    setSelected(null);
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  };
  const picked = selected ? byDate.get(selected) ?? [] : [];

  return (
    <Screen back={{ to: '/app/train', label: 'Workout' }} title="Calendar" subtitle="Training and rest days by month">
      <div className="split split--wide-left">
        <Card className="stack cal-card">
          <div className="row">
            <IconButton icon="chevronLeft" label="Previous month" tone="soft" onClick={() => shift(-1)} />
            <h2 className="t-headline grow" style={{ textAlign: 'center' }}>
              {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </h2>
            <IconButton icon="chevronRight" label="Next month" tone="soft" disabled={isCurrent} onClick={() => shift(1)} />
          </div>
          {q.isLoading ? (
            <LoadingState />
          ) : !q.data ? (
            <ErrorState compact error={q.error} onRetry={() => void q.refetch()} />
          ) : (
            <div className="cal">
              {WEEKDAYS.map((d, i) => (
                <span key={i} className="cal__dow t-caption c3">
                  {d}
                </span>
              ))}
              {cells.map((date, i) => {
                if (!date) return <span key={`b${i}`} />;
                const workouts = byDate.get(date) ?? [];
                const future = date > todayKey;
                return (
                  <button
                    key={date}
                    type="button"
                    className={`cal__day${workouts.length ? ' has' : ''}${date === todayKey ? ' is-today' : ''}${selected === date ? ' is-selected' : ''}`}
                    disabled={future}
                    onClick={() => setSelected(selected === date ? null : date)}
                    aria-label={`${date}: ${workouts.length} workouts`}
                    aria-pressed={selected === date}
                  >
                    {Number(date.slice(-2))}
                    {workouts.length > 1 && <span className="cal__count">{workouts.length}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
        {q.data && (
          <div className="grid-2">
            <StatCard icon="dumbbell" label="Workouts" value={q.data.summary.workouts} caption="This month" />
            <StatCard icon="calendar" label="Training days" value={q.data.summary.workoutDays} caption={`${q.data.summary.restDays} rest days`} tint="success" />
            <StatCard icon="clock" label="Time" value={formatDuration(q.data.summary.durationSeconds)} caption="Total trained" tint="accent" />
            <StatCard icon="flame" label="Rest days" value={q.data.summary.restDays} caption="Recovery counts too" tint="warning" />
          </div>
        )}
      </div>

      {selected && (
        <section className="stack">
          <h2 className="t-title3">{new Date(`${selected}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
          {picked.length ? (
            picked.map((w) => (
              <CardLink key={w.id} to={`/app/history/${w.id}`} className="activity-card" label={w.name}>
                <span className="icon-chip icon-chip--lg icon-chip--primary">
                  <Icon name={categoryIcon(w.categories[0])} size={22} strokeWidth={1.9} />
                </span>
                <div className="grow">
                  <div className="t-headline clip">{w.name}</div>
                  <div className="t-footnote c2 clip">
                    {new Date(w.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · {w.categories.map(label).join(', ')}
                  </div>
                </div>
                <div className="activity-card__right">
                  <div className="t-subhead w7">{formatVolume(w.totalVolumeKg, unit)}</div>
                  <div className="t-caption c3">{formatDuration(w.durationSeconds)}</div>
                </div>
              </CardLink>
            ))
          ) : (
            <Card>
              <EmptyState compact icon="sparkles" title="Rest day" message="Nothing logged on this day." />
            </Card>
          )}
        </section>
      )}
    </Screen>
  );
}

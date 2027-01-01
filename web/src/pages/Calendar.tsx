import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Empty, ErrorState, IconButton, Loading, PageHead, Stat } from '../components/ui';
import { useCalendar } from '../hooks/useProgress';
import { useUnit } from '../hooks/useProfile';
import { formatDuration, formatVolume, label } from '../utils/format';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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
    <div className="page">
      <PageHead
        index="05"
        kicker="Calendar"
        title={
          <>
            {cursor.toLocaleDateString(undefined, { month: 'long' })}
            <span className="signal"> {cursor.getFullYear()}</span>
          </>
        }
        actions={
          <div style={{ display: 'flex', gap: 4 }}>
            <IconButton icon="chevronLeft" label="Previous month" onClick={() => shift(-1)} />
            <IconButton icon="chevronRight" label="Next month" disabled={isCurrent} onClick={() => shift(1)} />
          </div>
        }
      />

      {q.data && (
        <section className="sheet cols-4">
          <div className="cell cell--tight">
            <Stat label="Workouts" value={q.data.summary.workouts} />
          </div>
          <div className="cell cell--tight">
            <Stat label="Training days" value={q.data.summary.workoutDays} />
          </div>
          <div className="cell cell--tight">
            <Stat label="Rest days" value={q.data.summary.restDays} />
          </div>
          <div className="cell cell--tight">
            <Stat label="Time" value={formatDuration(q.data.summary.durationSeconds)} />
          </div>
        </section>
      )}

      {q.isLoading ? (
        <Loading />
      ) : !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <section className="cal">
          {WEEKDAYS.map((d) => (
            <span key={d} className="cal__dow label">
              {d}
            </span>
          ))}
          {cells.map((date, i) => {
            if (!date) return <span key={`b${i}`} className="cal__day cal__day--blank" />;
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
              >
                <span className="num">{Number(date.slice(-2))}</span>
                {workouts.length > 0 && (
                  <span className="cal__marks">
                    {workouts.slice(0, 3).map((w) => (
                      <i key={w.id} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </section>
      )}

      {selected && (
        <section className="section">
          <h2 className="section__title">{new Date(`${selected}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
          {picked.length ? (
            <div className="rows">
              {picked.map((w) => (
                <Link key={w.id} to={`/app/history/${w.id}`} className="row">
                  <span className="row__idx">{new Date(w.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
                  <span style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                    <span className="row__title">{w.name}</span>
                    <span className="row__meta">{w.categories.map(label).join(', ')}</span>
                  </span>
                  <span className="num">
                    {formatDuration(w.durationSeconds)} · {formatVolume(w.totalVolumeKg, unit)}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <Empty title="Rest day">Nothing logged on this day.</Empty>
          )}
        </section>
      )}
    </div>
  );
}

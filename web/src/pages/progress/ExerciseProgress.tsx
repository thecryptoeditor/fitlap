import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ANALYTICS_RANGES, type AnalyticsRange, type BestValue, type RecordType } from '../../api/types';
import { LineChart } from '../../components/charts/LineChart';
import { Empty, ErrorState, Loading, PageHead, Segmented, Stat } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useExerciseProgress } from '../../hooks/useProgress';
import { formatClock, formatVolume, formatWeight, kgToUnit, label, longDate, round, shortDate } from '../../utils/format';
import { RECORD_LABEL, recordValue } from '../../utils/records';

const RANGE_LABEL: Record<AnalyticsRange, string> = { '4w': '4w', '12w': '12w', '6m': '6m', '1y': '1y', all: 'All' };
type Metric = 'weight' | 'e1rm' | 'volume' | 'reps' | 'time' | 'distance';

export function ExerciseProgress() {
  const { id = '' } = useParams();
  const unit = useUnit();
  const [range, setRange] = useState<AnalyticsRange>('12w');
  const q = useExerciseProgress(id, range);
  const cardio = q.data?.type === 'cardio';
  const [metric, setMetric] = useState<Metric | null>(null);
  const m: Metric = metric ?? (cardio ? 'time' : q.data?.type === 'bodyweight' ? 'reps' : 'weight');

  if (q.isLoading) return <Loading />;
  if (!q.data)
    return (
      <div className="page">
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </div>
    );
  const p = q.data;

  const metrics: { value: Metric; label: string }[] = cardio
    ? [
        { value: 'time', label: 'Time' },
        { value: 'distance', label: 'Distance' },
      ]
    : [
        { value: 'weight', label: 'Top weight' },
        { value: 'e1rm', label: 'Est. 1RM' },
        { value: 'volume', label: 'Volume' },
        { value: 'reps', label: 'Best reps' },
      ];

  const value = (pt: (typeof p.points)[number]) => {
    switch (m) {
      case 'weight':
        return pt.maxWeightKg != null ? round(kgToUnit(pt.maxWeightKg, unit), 1) : null;
      case 'e1rm':
        return pt.estimated1rmKg != null ? round(kgToUnit(pt.estimated1rmKg, unit), 1) : null;
      case 'volume':
        return round(kgToUnit(pt.volumeKg, unit), 0);
      case 'reps':
        return pt.maxReps;
      case 'time':
        return round(pt.durationSeconds / 60, 1);
      case 'distance':
        return round(pt.distanceKm, 2);
    }
  };
  const points = p.points.map((pt) => ({ label: shortDate(pt.date), value: value(pt) })).filter((x): x is { label: string; value: number } => x.value != null);
  const suffix = m === 'reps' ? 'reps' : m === 'time' ? 'min' : m === 'distance' ? 'km' : unit;

  const records: [RecordType, BestValue | null][] = [
    ['max_weight', p.records.maxWeight],
    ['estimated_1rm', p.records.estimated1rm],
    ['max_volume', p.records.maxVolume],
    ['max_reps', p.records.maxReps],
  ];
  const change = (v: number | null) => (v == null ? '—' : `${v > 0 ? '+' : ''}${round(v, 1)}%`);

  return (
    <div className="page">
      <PageHead
        back={{ to: '/app/progress', label: 'Progress' }}
        kicker={`${label(p.category)} · ${p.summary.totalSessions} sessions`}
        title={p.name ?? 'Exercise'}
        actions={
          <Link to={`/app/library/${p.exerciseId}`} className="btn">
            How to do it
          </Link>
        }
      />
      <section className="sheet cols-4">
        <div className="cell">
          <Stat label="Sessions in range" value={p.summary.sessionsInRange} sub={`${round(p.summary.perWeek, 1)} per week`} />
        </div>
        <div className="cell">
          <Stat label="Strength change" value={change(p.summary.strengthChangePercent)} />
        </div>
        <div className="cell">
          <Stat label="Volume change" value={change(p.summary.volumeChangePercent)} />
        </div>
        <div className="cell">
          <Stat label="First done" value={p.summary.firstPerformedAt ? shortDate(p.summary.firstPerformedAt) : '—'} sub={p.summary.lastPerformedAt ? `Last ${longDate(p.summary.lastPerformedAt)}` : undefined} />
        </div>
      </section>

      <section className="cell" style={{ border: '1px solid var(--rule)', padding: 24 }}>
        <div className="cell__head" style={{ flexWrap: 'wrap' }}>
          <Segmented label="Metric" value={m} onChange={setMetric} options={metrics} />
          <Segmented label="Range" value={range} onChange={setRange} options={ANALYTICS_RANGES.map((r) => ({ value: r, label: RANGE_LABEL[r] }))} />
        </div>
        {points.length ? <LineChart height={280} points={points} format={(v) => `${round(v, 1)}`} /> : <Empty title="No data in this range">Train this exercise to see the trend.</Empty>}
        <span className="label">{suffix}</span>
      </section>

      {!cardio && (
        <section className="section">
          <h2 className="section__title">Personal bests</h2>
          <div className="sheet cols-4">
            {records.map(([t, r]) => (
              <div key={t} className="cell">
                <span className="label signal">{RECORD_LABEL[t]}</span>
                <span className="num" style={{ fontSize: 30, letterSpacing: '-0.05em' }}>
                  {r ? recordValue(t, r.value, unit) : '—'}
                </span>
                {r && (
                  <span className="muted" style={{ fontSize: 13 }}>
                    {r.weightKg != null && r.reps != null ? `${formatWeight(r.weightKg, unit)} × ${r.reps} · ` : ''}
                    {shortDate(r.achievedAt)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <h2 className="section__title">Sessions</h2>
        {p.points.length ? (
          <div className="rows">
            {[...p.points].reverse().map((pt) => (
              <Link key={pt.sessionId} to={`/app/history/${pt.sessionId}`} className="row">
                <span className="row__idx">{shortDate(pt.date)}</span>
                <span style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                  <span className="row__title">{pt.sessionName}</span>
                  <span className="row__meta">
                    {pt.sets} sets · {pt.reps} reps
                  </span>
                </span>
                <span className="num">
                  {cardio
                    ? `${formatClock(pt.durationSeconds)}${pt.distanceKm ? ` · ${round(pt.distanceKm, 2)} km` : ''}`
                    : pt.bestSet
                      ? `${pt.bestSet.weightKg != null ? formatWeight(pt.bestSet.weightKg, unit) : 'BW'} × ${pt.bestSet.reps}`
                      : formatVolume(pt.volumeKg, unit)}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <Empty title="Not trained in this range" />
        )}
      </section>
    </div>
  );
}

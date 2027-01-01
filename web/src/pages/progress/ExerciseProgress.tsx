import { useState } from 'react';
import { useParams } from 'react-router';
import type { AnalyticsRange, BestValue, RecordType } from '../../api/types';
import { LineChart } from '../../components/charts/LineChart';
import { categoryIcon } from '../../components/exercise';
import { Icon } from '../../components/Icon';
import { ButtonLink, Card, EmptyState, ErrorState, ListGroup, ListRow, LoadingState, Screen, SectionHeader, SegmentedControl, StatCard } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useExerciseProgress } from '../../hooks/useProgress';
import { formatClock, formatVolume, formatWeight, kgToUnit, label, longDate, round, shortDate } from '../../utils/format';
import { RECORD_LABEL, recordValue } from '../../utils/records';

const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: '4w', label: '4W' },
  { value: '12w', label: '12W' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1Y' },
  { value: 'all', label: 'All' },
];
type Metric = 'weight' | 'e1rm' | 'volume' | 'reps' | 'time' | 'distance';

export function ExerciseProgress() {
  const { id = '' } = useParams();
  const unit = useUnit();
  const [range, setRange] = useState<AnalyticsRange>('12w');
  const q = useExerciseProgress(id, range);
  const cardio = q.data?.type === 'cardio';
  const [metric, setMetric] = useState<Metric | null>(null);
  const m: Metric = metric ?? (cardio ? 'time' : q.data?.type === 'bodyweight' ? 'reps' : 'weight');

  if (q.isLoading) return <LoadingState />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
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
    <Screen back={{ to: '/app/progress?tab=analytics', label: 'Progress' }} title={p.name ?? 'Exercise'} subtitle={`${label(p.category)} · ${p.summary.totalSessions} sessions`} right={<ButtonLink to={`/app/library/${p.exerciseId}`} variant="secondary" size="sm">How to</ButtonLink>}>
      <div className="grid-4">
        <StatCard icon="calendar" label="In range" value={p.summary.sessionsInRange} caption={`${round(p.summary.perWeek, 1)} per week`} />
        <StatCard icon="trendUp" label="Strength" value={change(p.summary.strengthChangePercent)} caption="Change in range" tint={(p.summary.strengthChangePercent ?? 0) >= 0 ? 'success' : 'danger'} />
        <StatCard icon="scale" label="Volume" value={change(p.summary.volumeChangePercent)} caption="Change in range" tint="accent" />
        <StatCard icon="flag" label="First done" value={p.summary.firstPerformedAt ? shortDate(p.summary.firstPerformedAt) : '—'} caption={p.summary.lastPerformedAt ? `Last ${longDate(p.summary.lastPerformedAt)}` : undefined} tint="info" />
      </div>

      <Card className="stack">
        <SegmentedControl label="Range" value={range} onChange={setRange} options={RANGES} />
        <SegmentedControl label="Metric" value={m} onChange={setMetric} options={metrics} />
        <LineChart height={260} points={points} format={(v) => `${round(v, 1)}`} emptyMessage="Train this exercise to see the trend" />
        <span className="t-caption c3">Values in {suffix}</span>
      </Card>

      {!cardio && (
        <section className="stack">
          <SectionHeader title="Personal bests" />
          <div className="grid-4">
            {records.map(([t, r]) => (
              <Card key={t} className="stack" style={{ gap: 4 }}>
                <span className="row" style={{ gap: 6 }}>
                  <Icon name="trophy" size={16} strokeWidth={2} className="c-warning" />
                  <span className="t-footnote w6 c2 clip">{RECORD_LABEL[t]}</span>
                </span>
                <span className="t-title3 w8">{r ? recordValue(t, r.value, unit) : '—'}</span>
                {r && (
                  <span className="t-caption c3">
                    {r.weightKg != null && r.reps != null ? `${formatWeight(r.weightKg, unit)} × ${r.reps} · ` : ''}
                    {shortDate(r.achievedAt)}
                  </span>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      {p.points.length ? (
        <ListGroup title="Sessions">
          {[...p.points].reverse().map((pt) => (
            <ListRow
              key={pt.sessionId}
              icon={categoryIcon(p.category)}
              title={pt.sessionName}
              subtitle={`${shortDate(pt.date)} · ${pt.sets} sets · ${pt.reps} reps`}
              value={
                cardio
                  ? `${formatClock(pt.durationSeconds)}${pt.distanceKm ? ` · ${round(pt.distanceKm, 2)} km` : ''}`
                  : pt.bestSet
                    ? `${pt.bestSet.weightKg != null ? formatWeight(pt.bestSet.weightKg, unit) : 'BW'} × ${pt.bestSet.reps}`
                    : formatVolume(pt.volumeKg, unit)
              }
              to={`/app/history/${pt.sessionId}`}
            />
          ))}
        </ListGroup>
      ) : (
        <Card>
          <EmptyState compact icon="chart" title="Not trained in this range" />
        </Card>
      )}
    </Screen>
  );
}

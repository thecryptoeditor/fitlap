import { useState } from 'react';
import { WEIGHT_RANGES, type WeightRange, type WeightRecord } from '../../api/types';
import { LineChart } from '../../components/charts/LineChart';
import { Button, Card, EmptyState, ErrorState, ListGroup, ProgressRing, SectionHeader, SegmentedControl, Skeleton, StatCard } from '../../components/ui';
import { WeightDialog } from '../../components/WeightDialog';
import { useUnit } from '../../hooks/useProfile';
import { useWeightHistory, useWeightStats } from '../../hooks/useWeights';
import { formatWeight, formatWeightDelta, kgToUnit, label, round, shortDate, weightValue } from '../../utils/format';
import { WeightRow } from './WeightHistory';

const RANGES = WEIGHT_RANGES.filter((r): r is Exclude<WeightRange, 'custom'> => r !== 'custom');
const RANGE_LABEL: Record<string, string> = { '7d': '7D', '30d': '30D', '3m': '3M', '6m': '6M', '1y': '1Y', all: 'All' };
const RANGE_LONG: Record<string, string> = { '7d': '7 days', '30d': '30 days', '3m': '3 months', '6m': '6 months', '1y': '1 year', all: 'all time' };

export function WeightPanel() {
  const unit = useUnit();
  const [range, setRange] = useState<Exclude<WeightRange, 'custom'>>('3m');
  const [editing, setEditing] = useState<WeightRecord | null | 'new'>(null);
  const stats = useWeightStats(range);
  const history = useWeightHistory(5);
  const entries = history.data?.pages[0]?.items ?? [];

  return (
    <>
      <Button block icon="plus" onClick={() => setEditing('new')}>
        Log weight
      </Button>

      {stats.isLoading ? (
        <Skeleton height={360} radius={20} />
      ) : !stats.data ? (
        <ErrorState error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        (() => {
          const { summary: s, rangeStats: r, points } = stats.data;
          return (
            <div className="split split--wide-left">
              <Card className="stack" style={{ gap: 14 }}>
                <div className="row">
                  <div className="grow">
                    <span className="t-overline">Current weight</span>
                    <div className="weight-card__value">
                      <span className="t-metric">{weightValue(s.currentKg, unit)}</span>
                      {s.currentKg != null && <span className="t-headline c2">{unit}</span>}
                    </div>
                    {s.bmi != null && (
                      <span className="t-caption c2">
                        BMI {s.bmi} · {label(s.bmiCategory)}
                      </span>
                    )}
                  </div>
                  {s.progressPercent != null && (
                    <ProgressRing progress={s.progressPercent} size={78} label="Progress to target">
                      <span className="t-headline w8">{s.progressPercent}%</span>
                    </ProgressRing>
                  )}
                </div>
                <SegmentedControl label="Range" value={range} onChange={setRange} options={RANGES.map((x) => ({ value: x, label: RANGE_LABEL[x] }))} />
                <LineChart
                  height={230}
                  points={points.map((p) => ({ label: shortDate(p.date), value: round(kgToUnit(p.weightKg, unit), 1) }))}
                  target={s.targetKg != null ? round(kgToUnit(s.targetKg, unit), 1) : null}
                  targetLabel={s.targetKg != null ? `Target ${weightValue(s.targetKg, unit)}` : undefined}
                  format={(v) => `${round(v, 1)}`}
                  emptyMessage="No entries in this range"
                />
                {r.minKg != null && r.maxKg != null && (
                  <div className="summary-card summary-card--flat">
                    <div>
                      <div className="t-subhead w7">{weightValue(r.minKg, unit)}</div>
                      <div className="t-caption c3">Lowest</div>
                    </div>
                    <div>
                      <div className="t-subhead w7">{weightValue(r.averageKg, unit)}</div>
                      <div className="t-caption c3">Average</div>
                    </div>
                    <div>
                      <div className="t-subhead w7">{weightValue(r.maxKg, unit)}</div>
                      <div className="t-caption c3">Highest</div>
                    </div>
                  </div>
                )}
              </Card>
              <div className="grid-2">
                <StatCard icon={(r.changeKg ?? 0) <= 0 ? 'trendDown' : 'trendUp'} label="Change" value={r.changeKg != null ? formatWeightDelta(r.changeKg, unit).replace(` ${unit}`, '') : '—'} unit={r.changeKg != null ? unit : undefined} caption={RANGE_LONG[range]} tint={(r.changeKg ?? 0) <= 0 ? 'success' : 'warning'} />
                <StatCard icon="calendar" label="Per week" value={r.avgWeeklyChangeKg != null ? formatWeightDelta(r.avgWeeklyChangeKg, unit).replace(` ${unit}`, '') : '—'} unit={r.avgWeeklyChangeKg != null ? unit : undefined} caption="Average change" tint="info" />
                <StatCard icon="target" label="To go" value={s.toGoKg != null ? weightValue(Math.abs(s.toGoKg), unit) : '—'} unit={s.toGoKg != null ? unit : undefined} caption={s.targetKg != null ? `Target ${formatWeight(s.targetKg, unit)}` : 'No target set'} />
                <StatCard icon="flag" label="Since start" value={s.totalChangeKg != null ? formatWeightDelta(s.totalChangeKg, unit).replace(` ${unit}`, '') : '—'} unit={s.totalChangeKg != null ? unit : undefined} caption={`${s.totalEntries} entries`} tint="accent" />
              </div>
            </div>
          );
        })()
      )}

      <section className="stack">
        <SectionHeader title="Recent weigh-ins" action={entries.length ? 'See all' : undefined} to="/app/progress/weight" />
        {entries.length ? (
          <ListGroup>
            {entries.map((w) => (
              <WeightRow key={w.id} w={w} unit={unit} onClick={() => setEditing(w)} />
            ))}
          </ListGroup>
        ) : history.isLoading ? (
          <Skeleton height={120} radius={16} />
        ) : (
          <Card>
            <EmptyState compact icon="scale" title="No weigh-ins yet" message="Log your weight to start the chart." />
          </Card>
        )}
      </section>

      {editing && <WeightDialog unit={unit} record={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

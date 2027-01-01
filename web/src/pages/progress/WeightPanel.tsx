import { useState } from 'react';
import { WEIGHT_RANGES, type WeightRange, type WeightRecord } from '../../api/types';
import { LineChart } from '../../components/charts/LineChart';
import { Button, Empty, ErrorState, Loading, Meter, Segmented, Stat } from '../../components/ui';
import { WeightDialog } from '../../components/WeightDialog';
import { useUnit } from '../../hooks/useProfile';
import { useWeightHistory, useWeightStats } from '../../hooks/useWeights';
import { formatWeight, formatWeightDelta, kgToUnit, label, longDate, round, shortDate, weightValue } from '../../utils/format';

const RANGES = WEIGHT_RANGES.filter((r): r is Exclude<WeightRange, 'custom'> => r !== 'custom');
const RANGE_LABEL: Record<string, string> = { '7d': '7 days', '30d': '30 days', '3m': '3 months', '6m': '6 months', '1y': '1 year', all: 'All' };

export function WeightPanel() {
  const unit = useUnit();
  const [range, setRange] = useState<Exclude<WeightRange, 'custom'>>('3m');
  const [editing, setEditing] = useState<WeightRecord | null | 'new'>(null);
  const stats = useWeightStats(range);
  const history = useWeightHistory(20);
  const entries = history.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="section" style={{ gap: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Segmented label="Range" value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r, label: RANGE_LABEL[r] }))} />
        <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
          Log weight
        </Button>
      </div>

      {stats.isLoading ? (
        <Loading />
      ) : !stats.data ? (
        <ErrorState error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        (() => {
          const { summary: s, rangeStats: r, points } = stats.data;
          return (
            <>
              <section className="sheet cols-4">
                <div className="cell">
                  <Stat label="Current" value={weightValue(s.currentKg, unit)} unit={s.currentKg != null ? unit : undefined} sub={s.bmi ? `BMI ${s.bmi} · ${label(s.bmiCategory)}` : undefined} />
                </div>
                <div className="cell">
                  <Stat label={`Change, ${RANGE_LABEL[range].toLowerCase()}`} value={r.changeKg != null ? formatWeightDelta(r.changeKg, unit).replace(` ${unit}`, '') : '—'} unit={r.changeKg != null ? unit : undefined} sub={r.avgWeeklyChangeKg != null ? `${formatWeightDelta(r.avgWeeklyChangeKg, unit)} a week` : undefined} />
                </div>
                <div className="cell">
                  <Stat label="To go" value={s.toGoKg != null ? weightValue(Math.abs(s.toGoKg), unit) : '—'} unit={s.toGoKg != null ? unit : undefined} sub={s.targetKg != null ? `Target ${formatWeight(s.targetKg, unit)}` : 'No target set'} />
                  {s.progressPercent != null && <Meter percent={s.progressPercent} label="Progress to target" />}
                </div>
                <div className="cell">
                  <Stat label="Since start" value={s.totalChangeKg != null ? formatWeightDelta(s.totalChangeKg, unit).replace(` ${unit}`, '') : '—'} unit={s.totalChangeKg != null ? unit : undefined} sub={`${s.totalEntries} entries`} />
                </div>
              </section>
              <section className="cell" style={{ border: '1px solid var(--rule)', padding: 24 }}>
                <div className="cell__head">
                  <span className="label">
                    <span className="signal">01 / </span>Weight, {unit}
                  </span>
                  {r.minKg != null && r.maxKg != null && (
                    <span className="label">
                      Low {weightValue(r.minKg, unit)} · High {weightValue(r.maxKg, unit)} · Avg {weightValue(r.averageKg, unit)}
                    </span>
                  )}
                </div>
                {points.length ? (
                  <LineChart
                    height={260}
                    points={points.map((p) => ({ label: shortDate(p.date), value: round(kgToUnit(p.weightKg, unit), 1) }))}
                    target={s.targetKg != null ? round(kgToUnit(s.targetKg, unit), 1) : null}
                    format={(v) => `${round(v, 1)}`}
                  />
                ) : (
                  <Empty title="No entries in this range">Log your weight to start the chart.</Empty>
                )}
              </section>
            </>
          );
        })()
      )}

      <section className="section">
        <h2 className="section__title">Entries</h2>
        {entries.length ? (
          <div className="rows">
            {entries.map((w) => (
              <button key={w.id} type="button" className="row" onClick={() => setEditing(w)}>
                <span className="row__idx">
                  <span className="dot" style={{ background: 'var(--ink-4)' }} />
                </span>
                <span style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                  <span className="row__title num">{formatWeight(w.weightKg, unit)}</span>
                  <span className="row__meta">
                    {longDate(w.recordedAt)}
                    {w.note ? ` · ${w.note}` : ''}
                  </span>
                </span>
                <span className={`num ${w.changeKg != null && w.changeKg < 0 ? 'ok' : ''}`}>{w.changeKg != null ? formatWeightDelta(w.changeKg, unit) : 'First'}</span>
              </button>
            ))}
          </div>
        ) : history.isLoading ? (
          <Loading />
        ) : (
          <Empty title="No weigh-ins yet" action={<Button size="sm" icon="plus" onClick={() => setEditing('new')}>Log weight</Button>} />
        )}
        {history.hasNextPage && (
          <Button variant="ghost" loading={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>
            Show older entries
          </Button>
        )}
      </section>

      {editing && <WeightDialog unit={unit} record={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

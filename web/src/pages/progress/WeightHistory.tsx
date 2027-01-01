import { useState } from 'react';
import type { WeightRecord, WeightUnit } from '../../api/types';
import { Button, Card, EmptyState, ErrorState, IconButton, ListGroup, ListRow, LoadingState, Screen } from '../../components/ui';
import { WeightDialog } from '../../components/WeightDialog';
import { useUnit } from '../../hooks/useProfile';
import { useWeightHistory } from '../../hooks/useWeights';
import { formatWeight, formatWeightDelta, longDate } from '../../utils/format';

export function WeightRow({ w, unit, onClick }: { w: WeightRecord; unit: WeightUnit; onClick: () => void }) {
  const down = w.changeKg != null && w.changeKg < 0;
  return (
    <ListRow
      icon="scale"
      tint="info"
      title={<span className="tnum w6">{formatWeight(w.weightKg, unit)}</span>}
      subtitle={`${longDate(w.recordedAt)}${w.note ? ` · ${w.note}` : ''}`}
      right={<span className={`t-footnote w7 ${w.changeKg == null ? 'c3' : down ? 'c-success' : 'c-warning'}`}>{w.changeKg != null ? formatWeightDelta(w.changeKg, unit) : 'First'}</span>}
      onClick={onClick}
    />
  );
}

const monthKey = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

export function WeightHistory() {
  const unit = useUnit();
  const q = useWeightHistory(30);
  const [editing, setEditing] = useState<WeightRecord | null | 'new'>(null);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const groups: { month: string; items: WeightRecord[] }[] = [];
  for (const w of items) {
    const m = monthKey(w.recordedAt);
    if (groups[groups.length - 1]?.month !== m) groups.push({ month: m, items: [] });
    groups[groups.length - 1].items.push(w);
  }

  return (
    <Screen back={{ to: '/app/progress', label: 'Progress' }} title="Weight history" subtitle="Tap an entry to edit or delete it" right={<IconButton icon="addCircle" label="Log weight" size={44} onClick={() => setEditing('new')} />}>
      {q.isLoading ? (
        <LoadingState />
      ) : !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon="scale" title="No weigh-ins yet" message="Your weight entries will be listed here." action={<Button size="md" onClick={() => setEditing('new')}>Log weight</Button>} />
        </Card>
      ) : (
        <div className="masonry">
          {groups.map((g) => (
            <ListGroup key={g.month} title={g.month}>
              {g.items.map((w) => (
                <WeightRow key={w.id} w={w} unit={unit} onClick={() => setEditing(w)} />
              ))}
            </ListGroup>
          ))}
        </div>
      )}
      {q.hasNextPage && (
        <Button variant="secondary" size="md" loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
          Show older entries
        </Button>
      )}
      {editing && <WeightDialog unit={unit} record={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </Screen>
  );
}

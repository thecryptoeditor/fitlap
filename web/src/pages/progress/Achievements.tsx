import { Icon } from '../../components/Icon';
import { Button, Card, CardLink, EmptyState, ErrorState, LoadingState, Screen } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useRecordHistory } from '../../hooks/useProgress';
import { longDate } from '../../utils/format';
import { RECORD_LABEL, recordValue } from '../../utils/records';

/** Every personal record that beat an earlier best, newest first. */
export function Achievements() {
  const unit = useUnit();
  const q = useRecordHistory();
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Screen narrow back={{ to: '/app/progress?tab=records', label: 'Progress' }} title="Achievements" subtitle="Every personal record you've set">
      {q.isLoading ? (
        <LoadingState />
      ) : !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon="trophy" title="No achievements yet" message="Beat one of your previous bests and it will be recorded here." />
        </Card>
      ) : (
        <div className="stack">
          {items.map((r) => {
            const gain = r.previousValue != null ? r.value - r.previousValue : null;
            return (
              <CardLink key={r.id} to={`/app/progress/exercise/${r.exerciseId}`} className="activity-card" label={`${r.exerciseName}, ${RECORD_LABEL[r.type]}`}>
                <span className="icon-chip icon-chip--warning" style={{ width: 40, height: 40, borderRadius: 12 }}>
                  <Icon name="trophy" size={20} strokeWidth={2} />
                </span>
                <div className="grow">
                  <div className="t-subhead w7 clip">{r.exerciseName}</div>
                  <div className="t-caption c2">
                    {RECORD_LABEL[r.type]} · {longDate(r.achievedAt)}
                  </div>
                </div>
                <div className="activity-card__right">
                  <div className="t-headline w8 c-warning">{recordValue(r.type, r.value, unit)}</div>
                  {gain != null && gain > 0 && <div className="t-caption w7 c-success">+{recordValue(r.type, gain, unit)}</div>}
                </div>
              </CardLink>
            );
          })}
        </div>
      )}
      {q.hasNextPage && (
        <Button variant="secondary" size="md" loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
          Show more
        </Button>
      )}
    </Screen>
  );
}

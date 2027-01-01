import { SessionCard } from '../../components/SessionCard';
import { Button, Card, EmptyState, ErrorState, IconLink, LoadingState, Screen } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useSessionHistory } from '../../hooks/useWorkouts';

const monthKey = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

export function History() {
  const unit = useUnit();
  const q = useSessionHistory(30);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const total = q.data?.pages[0]?.meta.total ?? 0;

  // Group by month, newest first.
  const groups: { month: string; items: typeof items }[] = [];
  for (const s of items) {
    const m = monthKey(s.startedAt);
    if (groups[groups.length - 1]?.month !== m) groups.push({ month: m, items: [] });
    groups[groups.length - 1].items.push(s);
  }

  return (
    <Screen
      back={{ to: '/app/train', label: 'Workout' }}
      title="History"
      subtitle={total ? `${total} workouts logged` : undefined}
      right={<IconLink to="/app/session/log" icon="addCircle" label="Log a past workout" size={44} />}
    >
      {q.isLoading ? (
        <LoadingState />
      ) : !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon="clock" title="No workouts yet" message="Finish or log a workout and it will be listed here." />
        </Card>
      ) : (
        groups.map((g) => (
          <section key={g.month} className="stack">
            <h2 className="t-overline" style={{ marginLeft: 4 }}>
              {g.month}
            </h2>
            <div className="card-grid">
              {g.items.map((s) => (
                <SessionCard key={s.id} session={s} unit={unit} />
              ))}
            </div>
          </section>
        ))
      )}
      {q.hasNextPage && (
        <Button variant="secondary" size="md" loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
          Load older workouts
        </Button>
      )}
    </Screen>
  );
}

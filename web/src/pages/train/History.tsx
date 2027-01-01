import { SessionRow } from '../../components/SessionRow';
import { Button, ButtonLink, Empty, ErrorState, Loading, PageHead } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useSessionHistory } from '../../hooks/useWorkouts';

const monthKey = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

export function History() {
  const unit = useUnit();
  const q = useSessionHistory(30);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const total = q.data?.pages[0]?.meta.total ?? 0;

  // Group by month, keeping order (newest first).
  const groups: { month: string; items: typeof items }[] = [];
  for (const s of items) {
    const m = monthKey(s.startedAt);
    if (groups[groups.length - 1]?.month !== m) groups.push({ month: m, items: [] });
    groups[groups.length - 1].items.push(s);
  }

  let n = 0;
  return (
    <div className="page">
      <PageHead
        index="06"
        kicker={`${total} workouts`}
        title={<>History<span className="signal">.</span></>}
        actions={
          <ButtonLink to="/app/session/log" icon="clock">
            Log past workout
          </ButtonLink>
        }
      />
      {q.isLoading ? (
        <Loading />
      ) : !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : items.length === 0 ? (
        <Empty title="No workouts yet">Finish or log a workout and it will be listed here.</Empty>
      ) : (
        groups.map((g) => (
          <section key={g.month} className="section">
            <div className="section__head">
              <h2 className="section__title">{g.month}</h2>
              <span className="label">{g.items.length} workouts</span>
            </div>
            <div className="rows">
              {g.items.map((s) => (
                <SessionRow key={s.id} s={s} unit={unit} index={n++} />
              ))}
            </div>
          </section>
        ))
      )}
      {q.hasNextPage && (
        <Button loading={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
          Load older workouts
        </Button>
      )}
    </div>
  );
}

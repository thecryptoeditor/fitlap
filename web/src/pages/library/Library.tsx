import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { errorMessage } from '../../api/client';
import { DIFFICULTIES, EQUIPMENT, EXERCISE_CATEGORIES, EXERCISE_TYPES, type Difficulty, type Equipment, type ExerciseCategory, type ExerciseFilters, type ExerciseSort, type ExerciseSummary, type ExerciseType } from '../../api/types';
import { CategoryCode } from '../../components/exercise';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { Button, Empty, ErrorState, IconButton, Loading, PageHead, Select } from '../../components/ui';
import { useDebounce } from '../../hooks/useDebounce';
import { useCategories, useExerciseList, useToggleFavourite } from '../../hooks/useExercises';
import { label } from '../../utils/format';

const list = <T extends string>(v: string | null, allowed: readonly T[]) => (v ? (v.split(',').filter((x) => allowed.includes(x as T)) as T[]) : undefined);

/** Reads and writes the library filters in the URL, so back and refresh keep them. */
function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const filters: ExerciseFilters = {
    category: list<ExerciseCategory>(params.get('cat'), EXERCISE_CATEGORIES),
    equipment: list<Equipment>(params.get('eq'), EQUIPMENT),
    difficulty: list<Difficulty>(params.get('level'), DIFFICULTIES),
    type: list<ExerciseType>(params.get('type'), EXERCISE_TYPES),
    favourites: params.get('fav') === '1' || undefined,
    sort: (params.get('sort') as ExerciseSort | null) ?? undefined,
  };
  const update = (patch: Record<string, string | undefined>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
        return next;
      },
      { replace: true },
    );
  return { filters, search: params.get('q') ?? '', update };
}

function toggle<T extends string>(arr: T[] | undefined, v: T) {
  const next = arr?.includes(v) ? arr.filter((x) => x !== v) : [...(arr ?? []), v];
  return next.length ? next.join(',') : undefined;
}

export function ExerciseCard({ e, onFavourite }: { e: ExerciseSummary; onFavourite: () => void }) {
  return (
    <div className="ex-card">
      <Link to={`/app/library/${e.id}`} className="ex-card__link" aria-label={e.name} />
      <div className="cell__head">
        <CategoryCode category={e.category} />
        <IconButton
          icon="heart"
          label={e.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          pressed={e.isFavourite}
          onClick={onFavourite}
          style={{ position: 'relative', zIndex: 1 }}
        />
      </div>
      <div style={{ display: 'grid', gap: 4 }}>
        <span className="label">{label(e.category)}</span>
        <h3 className="ex-card__name">{e.name}</h3>
        <span className="muted" style={{ fontSize: 14 }}>
          {e.primaryMuscle}
          {e.secondaryMuscles.length ? ` · ${e.secondaryMuscles.slice(0, 2).join(', ')}` : ''}
        </span>
      </div>
      <div className="chips" style={{ marginTop: 'auto' }}>
        <span className="tag">{label(e.difficulty)}</span>
        <span className="tag">{label(e.equipment[0])}</span>
        <span className="tag">
          {e.recommendedSets} × {e.recommendedReps}
        </span>
        {e.isCustom && <span className="tag tag--signal">Custom</span>}
      </div>
    </div>
  );
}

export function Library() {
  const toast = useToast();
  const { filters, search, update } = useUrlFilters();
  const [text, setText] = useState(search);
  const debounced = useDebounce(text.trim(), 300);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (debounced !== search) update({ q: debounced || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const query = useMemo(() => ({ ...filters, search: search || undefined }), [JSON.stringify(filters), search]); // eslint-disable-line react-hooks/exhaustive-deps
  const result = useExerciseList(query);
  const categories = useCategories();
  const fav = useToggleFavourite();
  const items = result.data?.pages.flatMap((p) => p.items) ?? [];
  const total = result.data?.pages[0]?.meta.total ?? 0;
  const extra = (filters.equipment?.length ?? 0) + (filters.difficulty?.length ?? 0) + (filters.type?.length ?? 0) + (filters.favourites ? 1 : 0);

  // Load the next page when the end of the grid scrolls into view.
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && result.hasNextPage && !result.isFetchingNextPage) void result.fetchNextPage();
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [result]);

  const counts = new Map(categories.data?.map((c) => [c.category, c.count]));

  return (
    <div className="page">
      <PageHead index="03" kicker="Library" title={<>Exercises<span className="signal">.</span></>} />

      <div className="section" style={{ gap: 14 }}>
        <div className="search">
          <Icon name="search" />
          <input type="search" placeholder="Search by name or muscle" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search exercises" />
          <Button variant={showFilters || extra ? 'primary' : 'default'} size="sm" icon="filter" onClick={() => setShowFilters((s) => !s)}>
            Filters{extra ? ` · ${extra}` : ''}
          </Button>
        </div>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={!filters.category?.length} onClick={() => update({ cat: undefined })}>
            All
          </button>
          {EXERCISE_CATEGORIES.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={!!filters.category?.includes(c)} onClick={() => update({ cat: toggle(filters.category, c) })}>
              {label(c)} <span className="count">{counts.get(c) ?? ''}</span>
            </button>
          ))}
        </div>

        {showFilters && (
          <div className="sheet cols-4 filters">
            <div className="cell cell--tight">
              <span className="label">Equipment</span>
              <div className="chips">
                {EQUIPMENT.map((x) => (
                  <button key={x} type="button" className="chip" aria-pressed={!!filters.equipment?.includes(x)} onClick={() => update({ eq: toggle(filters.equipment, x) })}>
                    {label(x)}
                  </button>
                ))}
              </div>
            </div>
            <div className="cell cell--tight">
              <span className="label">Difficulty</span>
              <div className="chips">
                {DIFFICULTIES.map((x) => (
                  <button key={x} type="button" className="chip" aria-pressed={!!filters.difficulty?.includes(x)} onClick={() => update({ level: toggle(filters.difficulty, x) })}>
                    {label(x)}
                  </button>
                ))}
              </div>
            </div>
            <div className="cell cell--tight">
              <span className="label">Type</span>
              <div className="chips">
                {EXERCISE_TYPES.map((x) => (
                  <button key={x} type="button" className="chip" aria-pressed={!!filters.type?.includes(x)} onClick={() => update({ type: toggle(filters.type, x) })}>
                    {label(x)}
                  </button>
                ))}
              </div>
              <button type="button" className="chip" aria-pressed={!!filters.favourites} onClick={() => update({ fav: filters.favourites ? undefined : '1' })}>
                <Icon name="heart" size={13} /> Favourites only
              </button>
            </div>
            <div className="cell cell--tight">
              <Select
                label="Sort"
                value={filters.sort ?? 'name'}
                onChange={(e) => update({ sort: e.target.value === 'name' ? undefined : e.target.value })}
                options={[
                  { value: 'name', label: 'Name A to Z' },
                  { value: '-name', label: 'Name Z to A' },
                  { value: 'difficulty', label: 'Easiest first' },
                  { value: '-difficulty', label: 'Hardest first' },
                  { value: 'newest', label: 'Newest' },
                ]}
              />
              <Button size="sm" variant="ghost" onClick={() => update({ eq: undefined, level: undefined, type: undefined, fav: undefined, sort: undefined })}>
                Clear filters
              </Button>
            </div>
          </div>
        )}
      </div>

      <section className="section">
        <span className="label">
          {result.isLoading ? 'Loading' : `${total} exercise${total === 1 ? '' : 's'}`}
        </span>
        {result.isLoading ? (
          <Loading />
        ) : !result.data ? (
          <ErrorState error={result.error} onRetry={() => void result.refetch()} />
        ) : items.length === 0 ? (
          <Empty title="No exercises match" action={<Button size="sm" onClick={() => (setText(''), update({ q: undefined, cat: undefined, eq: undefined, level: undefined, type: undefined, fav: undefined }))}>Clear search and filters</Button>}>
            Try a different search or loosen the filters.
          </Empty>
        ) : (
          <div className="sheet cols-3">
            {items.map((e) => (
              <ExerciseCard key={e.id} e={e} onFavourite={() => fav.mutate({ id: e.id, isFavourite: !e.isFavourite }, { onError: (err) => toast(errorMessage(err), 'error') })} />
            ))}
          </div>
        )}
        <div ref={sentinel} />
        {result.isFetchingNextPage && <Loading />}
      </section>
    </div>
  );
}

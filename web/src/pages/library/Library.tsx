import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { errorMessage } from '../../api/client';
import { DIFFICULTIES, EQUIPMENT, EXERCISE_CATEGORIES, EXERCISE_TYPES, type Difficulty, type Equipment, type ExerciseCategory, type ExerciseFilters, type ExerciseSort, type ExerciseType } from '../../api/types';
import { CATEGORY_META, CategoryTile, ExerciseCard } from '../../components/exercise';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { Button, Card, Chip, Dialog, EmptyState, ErrorState, LoadingState, MultiOptionGroup, OptionGroup, Screen, Skeleton } from '../../components/ui';
import { useDebounce } from '../../hooks/useDebounce';
import { useCategories, useExerciseList, useToggleFavourite } from '../../hooks/useExercises';
import { label } from '../../utils/format';

const SORTS: { value: ExerciseSort; label: string }[] = [
  { value: 'name', label: 'Name A to Z' },
  { value: '-name', label: 'Name Z to A' },
  { value: 'difficulty', label: 'Easiest first' },
  { value: '-difficulty', label: 'Hardest first' },
  { value: 'newest', label: 'Newest' },
];

const RECENT_KEY = 'fitlap.recentSearches';
const readRecent = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as string[];
  } catch {
    return [];
  }
};

const csv = <T extends string>(v: string | null, allowed: readonly T[]) => (v ? (v.split(',').filter((x) => allowed.includes(x as T)) as T[]) : undefined);
const join = (arr: string[] | undefined) => (arr?.length ? arr.join(',') : undefined);

/** Library filters live in the URL, so back and refresh keep them. */
function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const filters: ExerciseFilters = {
    category: csv<ExerciseCategory>(params.get('cat'), EXERCISE_CATEGORIES),
    equipment: csv<Equipment>(params.get('eq'), EQUIPMENT),
    difficulty: csv<Difficulty>(params.get('level'), DIFFICULTIES),
    type: csv<ExerciseType>(params.get('type'), EXERCISE_TYPES),
    favourites: params.get('fav') === '1' || undefined,
    sort: (params.get('sort') as ExerciseSort | null) ?? undefined,
  };
  const set = (f: ExerciseFilters) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        const patch: Record<string, string | undefined> = {
          cat: join(f.category),
          eq: join(f.equipment),
          level: join(f.difficulty),
          type: join(f.type),
          fav: f.favourites ? '1' : undefined,
          sort: f.sort && f.sort !== 'name' ? f.sort : undefined,
        };
        for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
        return next;
      },
      { replace: true },
    );
  const setSearch = (q: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (q) next.set('q', q);
        else next.delete('q');
        return next;
      },
      { replace: true },
    );
  return { filters, set, search: params.get('q') ?? '', setSearch };
}

export function Library() {
  const toast = useToast();
  const { filters, set, search, setSearch } = useUrlFilters();
  const [text, setText] = useState(search);
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState(readRecent);
  const [showFilters, setShowFilters] = useState(false);
  const debounced = useDebounce(text.trim(), 300);

  useEffect(() => {
    if (debounced !== search) setSearch(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const query = useMemo(() => ({ ...filters, search: search || undefined }), [JSON.stringify(filters), search]); // eslint-disable-line react-hooks/exhaustive-deps
  const result = useExerciseList(query);
  const categories = useCategories();
  const fav = useToggleFavourite();
  const items = result.data?.pages.flatMap((p) => p.items) ?? [];
  const total = result.data?.pages[0]?.meta.total ?? 0;
  const activeCount = (filters.category?.length ?? 0) + (filters.equipment?.length ?? 0) + (filters.difficulty?.length ?? 0) + (filters.type?.length ?? 0) + (filters.sort && filters.sort !== 'name' ? 1 : 0);

  const remember = () => {
    const q = text.trim();
    if (q.length < 2) return;
    const next = [q, ...recent.filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setRecent(next);
  };

  // Load the next page when the end of the list scrolls into view.
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && result.hasNextPage && !result.isFetchingNextPage) void result.fetchNextPage();
      },
      { rootMargin: '400px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [result]);

  const oneCategory = filters.category?.length === 1 ? filters.category[0] : null;
  const clearAll = () => {
    setText('');
    setSearch('');
    set({});
  };

  return (
    <Screen title="Exercises">
      <div className="stack">
        <div className="row" style={{ gap: 10 }}>
          <label className="search-field grow">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Search exercises or muscles"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 150)}
              onKeyDown={(e) => e.key === 'Enter' && remember()}
              aria-label="Search exercises"
            />
            {text && (
              <button type="button" className="search-clear" onClick={() => setText('')} aria-label="Clear search">
                <Icon name="x" size={12} strokeWidth={3} />
              </button>
            )}
          </label>
          <button type="button" className={`filter-btn${activeCount ? ' is-on' : ''}`} onClick={() => setShowFilters(true)} aria-label={`Filters${activeCount ? `, ${activeCount} active` : ''}`}>
            <Icon name="sliders" size={20} strokeWidth={2} />
            {activeCount > 0 && <span className="filter-btn__count">{activeCount}</span>}
          </button>
        </div>
        {focused && !text && recent.length > 0 && (
          <div className="stack" style={{ gap: 8 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="t-footnote w6 c2">Recent searches</span>
              <button type="button" className="t-footnote c-primary" onMouseDown={(e) => e.preventDefault()} onClick={() => (localStorage.removeItem(RECENT_KEY), setRecent([]))}>
                Clear
              </button>
            </div>
            <div className="chip-wrap">
              {recent.map((r) => (
                <span key={r} onMouseDown={(e) => e.preventDefault()}>
                  <Chip size="sm" icon="clock" label={r} onClick={() => setText(r)} />
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="chip-scroll tiles">
        {categories.isLoading
          ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} width={128} height={104} radius={18} style={{ flex: 'none' }} />)
          : categories.data?.map((c) => (
              <CategoryTile key={c.category} category={c.category} count={c.count} selected={oneCategory === c.category} onClick={() => set({ ...filters, category: oneCategory === c.category ? undefined : [c.category] })} />
            ))}
      </div>

      <div className="row" style={{ gap: 8 }}>
        <Chip label="All" selected={!filters.favourites} onClick={() => set({ ...filters, favourites: undefined })} />
        <Chip label="Favourites" icon="heart" selected={!!filters.favourites} onClick={() => set({ ...filters, favourites: true })} />
        <span className="grow" />
        <span className="t-footnote c2">{result.isLoading ? '' : `${total} exercise${total === 1 ? '' : 's'}`}</span>
      </div>

      {result.isLoading ? (
        <LoadingState />
      ) : !result.data ? (
        <ErrorState error={result.error} onRetry={() => void result.refetch()} />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={filters.favourites ? 'heart' : 'search'}
            title={filters.favourites ? 'No favourites yet' : 'No exercises found'}
            message={filters.favourites ? 'Tap the heart on any exercise to save it here.' : 'Try a different search or clear your filters.'}
            action={
              !filters.favourites && (
                <Button variant="secondary" size="md" onClick={clearAll}>
                  Clear filters
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="card-grid">
          {items.map((e) => (
            <ExerciseCard key={e.id} exercise={e} onToggleFavourite={() => fav.mutate({ id: e.id, isFavourite: !e.isFavourite }, { onError: (err) => toast(errorMessage(err), 'error') })} />
          ))}
        </div>
      )}
      <div ref={sentinel} />
      {result.isFetchingNextPage && <LoadingState />}

      {showFilters && <FiltersSheet value={filters} onApply={(f) => (set({ ...f, favourites: filters.favourites }), setShowFilters(false))} onClose={() => setShowFilters(false)} />}
    </Screen>
  );
}

/** Same options as the app's Filters screen. Changes apply when you press "Show results". */
function FiltersSheet({ value, onApply, onClose }: { value: ExerciseFilters; onApply: (f: ExerciseFilters) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<ExerciseFilters>(value);
  const update = (patch: Partial<ExerciseFilters>) => setDraft((d) => ({ ...d, ...patch }));
  return (
    <Dialog
      title="Filters"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" size="md" onClick={() => setDraft({})}>
            Reset
          </Button>
          <Button size="md" onClick={() => onApply(draft)}>
            Show results
          </Button>
        </>
      }
    >
      <OptionGroup label="Sort by" options={SORTS} value={draft.sort ?? 'name'} onChange={(v) => update({ sort: v })} />
      <MultiOptionGroup label="Muscle group" options={EXERCISE_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_META[c].label }))} value={draft.category ?? []} onChange={(v) => update({ category: v })} />
      <MultiOptionGroup label="Difficulty" options={DIFFICULTIES.map((d) => ({ value: d, label: label(d) }))} value={draft.difficulty ?? []} onChange={(v) => update({ difficulty: v })} />
      <MultiOptionGroup label="Exercise type" options={EXERCISE_TYPES.map((t) => ({ value: t, label: label(t) }))} value={draft.type ?? []} onChange={(v) => update({ type: v })} />
      <MultiOptionGroup label="Equipment" options={EQUIPMENT.map((e) => ({ value: e, label: label(e) }))} value={draft.equipment ?? []} onChange={(v) => update({ equipment: v })} />
    </Dialog>
  );
}

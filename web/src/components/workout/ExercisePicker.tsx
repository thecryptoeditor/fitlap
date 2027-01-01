import { useMemo, useState } from 'react';
import { EXERCISE_CATEGORIES, type ExerciseCategory, type ExerciseSummary } from '../../api/types';
import { useDebounce } from '../../hooks/useDebounce';
import { useExerciseList } from '../../hooks/useExercises';
import { label } from '../../utils/format';
import { CATEGORY_META, ExerciseIllustration } from '../exercise';
import { Icon } from '../Icon';
import { Button, Chip, Dialog, EmptyState, LoadingState } from '../ui';

/** Pick one or more exercises from the library (or exactly one with `single`). */
export function ExercisePicker({ onPick, onClose, single }: { onPick: (list: ExerciseSummary[]) => void; onClose: () => void; single?: boolean }) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<ExerciseCategory | null>(null);
  const [picked, setPicked] = useState<Map<string, ExerciseSummary>>(new Map());
  const search = useDebounce(text.trim(), 250);
  const filters = useMemo(() => ({ search: search || undefined, category: category ? [category] : undefined }), [search, category]);
  const list = useExerciseList(filters);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  const choose = (e: ExerciseSummary) => {
    if (single) return onPick([e]);
    setPicked((prev) => {
      const next = new Map(prev);
      if (next.has(e.id)) next.delete(e.id);
      else next.set(e.id, e);
      return next;
    });
  };

  return (
    <Dialog
      wide
      title={single ? 'Choose exercise' : 'Add exercises'}
      onClose={onClose}
      footer={
        single ? undefined : (
          <Button size="md" block disabled={!picked.size} onClick={() => onPick([...picked.values()])}>
            {picked.size ? `Add ${picked.size} exercise${picked.size === 1 ? '' : 's'}` : 'Select exercises'}
          </Button>
        )
      }
    >
      <label className="search-field">
        <Icon name="search" size={18} />
        <input type="search" placeholder="Search exercises" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search exercises" />
      </label>
      <div className="chip-scroll" style={{ margin: '0 -20px', padding: '0 20px' }}>
        <Chip label="All" selected={!category} onClick={() => setCategory(null)} />
        {EXERCISE_CATEGORIES.map((c) => (
          <Chip key={c} label={CATEGORY_META[c].label} selected={category === c} onClick={() => setCategory(category === c ? null : c)} />
        ))}
      </div>
      {list.isLoading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState compact icon="search" title="Nothing found" message="Try another search." />
      ) : (
        <div className="list-group__box">
          {items.map((e) => {
            const on = picked.has(e.id);
            return (
              <button key={e.id} type="button" className="list-row list-row--press" aria-pressed={on} onClick={() => choose(e)}>
                <ExerciseIllustration category={e.category} imageUrl={e.imageUrl} size={40} radius={11} />
                <span className="list-row__body">
                  <span className="list-row__text">
                    <span className="t-callout clip">{e.name}</span>
                    <span className="t-caption c3 clip">
                      {e.primaryMuscle} · {label(e.equipment[0])} · {label(e.difficulty)}
                    </span>
                  </span>
                  {!single && (
                    <span className={`pick-check${on ? ' is-on' : ''}`} aria-hidden>
                      <Icon name={on ? 'check' : 'plus'} size={16} strokeWidth={2.6} />
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {list.hasNextPage && (
        <Button variant="secondary" size="md" loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
          Show more
        </Button>
      )}
    </Dialog>
  );
}

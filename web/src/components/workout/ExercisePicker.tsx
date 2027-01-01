import { useMemo, useState } from 'react';
import { EXERCISE_CATEGORIES, type ExerciseCategory, type ExerciseSummary } from '../../api/types';
import { useDebounce } from '../../hooks/useDebounce';
import { useExerciseList } from '../../hooks/useExercises';
import { label } from '../../utils/format';
import { CategoryCode } from '../exercise';
import { Icon } from '../Icon';
import { Button, Dialog, Empty, Loading } from '../ui';

/** Pick one or more exercises from the library. */
export function ExercisePicker({ onPick, onClose }: { onPick: (list: ExerciseSummary[]) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<ExerciseCategory | null>(null);
  const [picked, setPicked] = useState<Map<string, ExerciseSummary>>(new Map());
  const search = useDebounce(text.trim(), 250);
  const filters = useMemo(() => ({ search: search || undefined, category: category ? [category] : undefined }), [search, category]);
  const list = useExerciseList(filters);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  const togglePick = (e: ExerciseSummary) =>
    setPicked((prev) => {
      const next = new Map(prev);
      if (next.has(e.id)) next.delete(e.id);
      else next.set(e.id, e);
      return next;
    });

  return (
    <Dialog
      wide
      title="Add exercises"
      onClose={onClose}
      footer={
        <>
          <span className="label" style={{ marginRight: 'auto', alignSelf: 'center' }}>
            {picked.size} selected
          </span>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!picked.size} onClick={() => onPick([...picked.values()])}>
            Add {picked.size || ''} exercise{picked.size === 1 ? '' : 's'}
          </Button>
        </>
      }
    >
      <div className="search">
        <Icon name="search" />
        <input type="search" placeholder="Search exercises" value={text} onChange={(e) => setText(e.target.value)} aria-label="Search exercises" />
      </div>
      <div className="chips">
        <button type="button" className="chip" aria-pressed={!category} onClick={() => setCategory(null)}>
          All
        </button>
        {EXERCISE_CATEGORIES.map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(category === c ? null : c)}>
            {label(c)}
          </button>
        ))}
      </div>
      {list.isLoading ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty title="Nothing found">Try another search.</Empty>
      ) : (
        <div className="rows">
          {items.map((e) => {
            const on = picked.has(e.id);
            return (
              <button key={e.id} type="button" className={`row pick-row${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => togglePick(e)}>
                <CategoryCode category={e.category} size={34} />
                <span style={{ display: 'grid', gap: 2, minWidth: 0 }}>
                  <span className="row__title">{e.name}</span>
                  <span className="row__meta">
                    {e.primaryMuscle} · {label(e.equipment[0])} · {label(e.difficulty)}
                  </span>
                </span>
                <span className={`tick${on ? ' is-on' : ''}`} aria-hidden>
                  <Icon name={on ? 'check' : 'plus'} size={16} strokeWidth={2.2} />
                </span>
              </button>
            );
          })}
          {list.hasNextPage && (
            <Button variant="ghost" loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
              Show more
            </Button>
          )}
        </div>
      )}
    </Dialog>
  );
}

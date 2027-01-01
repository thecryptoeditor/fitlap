import { useState } from 'react';
import type { PerformedSet, WeightUnit } from '../../api/types';
import type { DraftExercise } from '../../hooks/useExerciseDraft';
import { kgToUnit, round, unitToKg } from '../../utils/format';
import { categoryIcon } from '../exercise';
import { Icon } from '../Icon';
import { ActionSheet, Card } from '../ui';
import { NumberInput } from './NumberInput';
import { describeSet } from './setFields';

/**
 * - live: sets are ticked off as they're done (starts the rest timer)
 * - log:  recording a finished workout; ticks still decide which sets count
 * - plan: target sets for a plan, no ticks or history
 */
export type SetsMode = 'live' | 'log' | 'plan';

interface Props {
  item: DraftExercise;
  index: number;
  count: number;
  unit: WeightUnit;
  mode: SetsMode;
  previous?: PerformedSet[];
  onChangeSet: (index: number, set: PerformedSet) => void;
  onToggleSet: (index: number) => void;
  onAddSet: () => void;
  onRemoveSet: (index: number) => void;
  onNotes: (notes: string) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}

/** One exercise in a workout: its sets as a small table, like the app's ExerciseSetsCard. */
export function SetsCard({ item, index, count, unit, mode, previous, onChangeSet, onToggleSet, onAddSet, onRemoveSet, onNotes, onMove, onRemove }: Props) {
  const cardio = item.type === 'cardio';
  const ticks = mode !== 'plan';
  const done = item.sets.filter((s) => s.completed).length;
  const [menu, setMenu] = useState(false);
  const [setMenuFor, setSetMenuFor] = useState<number | null>(null);
  const cols = `40px ${ticks ? 'minmax(0,1.2fr) ' : ''}minmax(0,1fr) minmax(0,1fr)${ticks ? ' 40px' : ''}`;

  return (
    <Card className="sets-card">
      <header className="row">
        <span className="icon-chip icon-chip--primary" style={{ width: 36, height: 36, borderRadius: 11 }}>
          <Icon name={categoryIcon(item.category)} size={18} strokeWidth={2} />
        </span>
        <div className="grow">
          <div className="t-headline clip">{item.name}</div>
          <div className="t-caption c3">{ticks ? `${done}/${item.sets.length} sets done` : `${item.sets.length} target sets`}</div>
        </div>
        <button type="button" className="sets-card__menu" onClick={() => setMenu(true)} aria-label={`Options for ${item.name}`}>
          <Icon name="more" size={22} strokeWidth={3} />
        </button>
      </header>

      <div role="table" aria-label={`${item.name} sets`} className="sets-table">
        <div role="row" className="sets-row" style={{ gridTemplateColumns: cols }}>
          <span className="t-overline">Set</span>
          {ticks && <span className="t-overline">Previous</span>}
          <span className="t-overline sets-row__c">{cardio ? 'min' : item.type === 'bodyweight' ? `+${unit}` : unit}</span>
          <span className="t-overline sets-row__c">{cardio ? 'km' : 'reps'}</span>
          {ticks && <span />}
        </div>
        {item.sets.map((s, i) => {
          const isDone = ticks && s.completed;
          return (
            <div key={i} role="row" className="sets-row" style={{ gridTemplateColumns: cols }}>
              <button type="button" className={`set-badge${isDone ? ' is-done' : ''}`} onClick={() => setSetMenuFor(i)} aria-label={`Set ${i + 1} options`}>
                {i + 1}
              </button>
              {ticks && <span className="t-caption c3 clip">{previous?.[i] ? describeSet(previous[i], item.type, unit) : '—'}</span>}
              {cardio ? (
                <>
                  <NumberInput label={`Set ${i + 1} minutes`} max={1440} done={isDone} value={s.durationSeconds != null ? round(s.durationSeconds / 60, 2) : null} onChange={(v) => onChangeSet(i, { ...s, durationSeconds: v == null ? null : Math.round(v * 60) })} />
                  <NumberInput label={`Set ${i + 1} distance in kilometres`} max={1000} done={isDone} value={s.distanceKm} onChange={(v) => onChangeSet(i, { ...s, distanceKm: v })} />
                </>
              ) : (
                <>
                  <NumberInput
                    label={`Set ${i + 1} weight in ${unit}`}
                    max={unit === 'lbs' ? 2200 : 1000}
                    done={isDone}
                    placeholder={item.type === 'bodyweight' ? 'BW' : '—'}
                    value={s.weightKg != null ? round(kgToUnit(s.weightKg, unit), 2) : null}
                    onChange={(v) => onChangeSet(i, { ...s, weightKg: v == null ? null : unitToKg(v, unit) })}
                  />
                  <NumberInput label={`Set ${i + 1} reps`} integer max={1000} done={isDone} value={s.reps} onChange={(v) => onChangeSet(i, { ...s, reps: v })} />
                </>
              )}
              {ticks && (
                <button type="button" role="checkbox" className={`set-check${s.completed ? ' is-on' : ''}`} aria-checked={s.completed} aria-label={`Mark set ${i + 1} ${s.completed ? 'not done' : 'done'}`} onClick={() => onToggleSet(i)}>
                  <Icon name="check" size={20} strokeWidth={2.6} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button type="button" className="add-set" onClick={onAddSet} aria-label={`Add set to ${item.name}`}>
        <Icon name="plus" size={18} strokeWidth={2.4} /> Add set
      </button>
      <textarea className="sets-card__notes" rows={1} placeholder="Notes" value={item.notes} maxLength={500} onChange={(e) => onNotes(e.target.value)} aria-label={`Notes for ${item.name}`} />

      {menu && (
        <ActionSheet
          title={item.name}
          onClose={() => setMenu(false)}
          actions={[
            ...(index > 0 ? [{ label: 'Move up', icon: 'chevronUp' as const, onSelect: () => onMove(-1) }] : []),
            ...(index < count - 1 ? [{ label: 'Move down', icon: 'chevronDown' as const, onSelect: () => onMove(1) }] : []),
            { label: 'Remove exercise', icon: 'trash', danger: true, onSelect: onRemove },
          ]}
        />
      )}
      {setMenuFor != null && <ActionSheet title={`Set ${setMenuFor + 1}`} onClose={() => setSetMenuFor(null)} actions={[{ label: 'Remove set', icon: 'trash', danger: true, onSelect: () => onRemoveSet(setMenuFor) }]} />}
    </Card>
  );
}

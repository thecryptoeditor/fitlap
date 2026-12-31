import { Link } from 'react-router';
import type { PerformedSet, WeightUnit } from '../../api/types';
import type { DraftExercise } from '../../hooks/useExerciseDraft';
import { kgToUnit, round, unitToKg } from '../../utils/format';
import { CategoryCode } from '../exercise';
import { Icon } from '../Icon';
import { IconButton } from '../ui';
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

export function SetsCard({ item, index, count, unit, mode, previous, onChangeSet, onToggleSet, onAddSet, onRemoveSet, onNotes, onMove, onRemove }: Props) {
  const cardio = item.type === 'cardio';
  const ticks = mode !== 'plan';
  const done = item.sets.filter((s) => s.completed).length;
  const cols = `44px ${ticks ? 'minmax(0,1.1fr) ' : ''}minmax(0,1fr) minmax(0,1fr) ${ticks ? '44px ' : ''}34px`;

  return (
    <article className="sets-card">
      <header className="sets-card__head">
        <CategoryCode category={item.category} size={38} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <span className="label">
            {String(index + 1).padStart(2, '0')} / {ticks ? `${done} of ${item.sets.length} sets done` : `${item.sets.length} sets`}
          </span>
          <Link to={`/app/library/${item.exerciseId}`} className="sets-card__name">
            {item.name}
          </Link>
        </div>
        <div style={{ display: 'flex' }}>
          <IconButton icon="chevronUp" label="Move up" disabled={index === 0} onClick={() => onMove(-1)} />
          <IconButton icon="chevronDown" label="Move down" disabled={index === count - 1} onClick={() => onMove(1)} />
          <IconButton icon="trash" label={`Remove ${item.name}`} onClick={onRemove} />
        </div>
      </header>

      <div className="sets-table" role="table" aria-label={`${item.name} sets`}>
        <div className="sets-row sets-row--head" role="row" style={{ gridTemplateColumns: cols }}>
          <span className="label">Set</span>
          {ticks && <span className="label">Last time</span>}
          <span className="label">{cardio ? 'Minutes' : item.type === 'bodyweight' ? `+${unit}` : unit}</span>
          <span className="label">{cardio ? 'km' : 'Reps'}</span>
          {ticks && <span className="label">Done</span>}
          <span />
        </div>
        {item.sets.map((s, i) => {
          const isDone = ticks && s.completed;
          return (
            <div key={i} className={`sets-row${isDone ? ' is-done' : ''}`} role="row" style={{ gridTemplateColumns: cols }}>
              <span className="num sets-row__n">{i + 1}</span>
              {ticks && <span className="muted num" style={{ fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{previous?.[i] ? describeSet(previous[i], item.type, unit) : '—'}</span>}
              {cardio ? (
                <>
                  <NumberInput label={`Set ${i + 1} minutes`} max={1440} done={isDone} value={s.durationSeconds != null ? round(s.durationSeconds / 60, 2) : null} onChange={(v) => onChangeSet(i, { ...s, durationSeconds: v == null ? null : Math.round(v * 60) })} />
                  <NumberInput label={`Set ${i + 1} distance`} max={1000} done={isDone} value={s.distanceKm} onChange={(v) => onChangeSet(i, { ...s, distanceKm: v })} />
                </>
              ) : (
                <>
                  <NumberInput
                    label={`Set ${i + 1} weight`}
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
                <button type="button" className={`tick${s.completed ? ' is-on' : ''}`} aria-pressed={s.completed} aria-label={`Set ${i + 1} done`} onClick={() => onToggleSet(i)}>
                  <Icon name="check" size={16} strokeWidth={2.2} />
                </button>
              )}
              <IconButton icon="x" label={`Remove set ${i + 1}`} onClick={() => onRemoveSet(i)} />
            </div>
          );
        })}
      </div>

      <footer className="sets-card__foot">
        <button type="button" className="chip" onClick={onAddSet}>
          <Icon name="plus" size={13} /> Add set
        </button>
        <input className="sets-card__notes" placeholder="Notes for this exercise" value={item.notes} maxLength={500} onChange={(e) => onNotes(e.target.value)} aria-label={`${item.name} notes`} />
      </footer>
    </article>
  );
}

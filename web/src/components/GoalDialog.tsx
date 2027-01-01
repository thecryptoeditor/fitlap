import { useState } from 'react';
import { errorMessage } from '../api/client';
import { GOAL_TYPES, type Goal, type GoalStatus, type GoalType, type WeightUnit } from '../api/types';
import { useMe } from '../hooks/useProfile';
import { useDeleteGoal, useSaveGoal } from '../hooks/useProgress';
import { kgToUnit, parseDecimal, round, unitToKg } from '../utils/format';
import { GOAL_META } from '../utils/goals';
import { useToast } from './Toast';
import { ExercisePicker } from './workout/ExercisePicker';
import { Button, Dialog, TextField } from './ui';

/** Target limits in the unit the user types (weights converted from the kg limits the API enforces). */
function limits(type: GoalType, unit: WeightUnit) {
  const kg = (v: number) => round(kgToUnit(v, unit), 0);
  switch (type) {
    case 'target_weight':
      return { min: kg(20), max: kg(500), suffix: unit, integer: false };
    case 'exercise_strength':
      return { min: kg(1), max: kg(1000), suffix: unit, integer: false };
    case 'weekly_workouts':
      return { min: 1, max: 14, suffix: 'per week', integer: true };
    case 'daily_activity':
      return { min: 5, max: 600, suffix: 'min / day', integer: true };
    case 'exercise_reps':
      return { min: 1, max: 1000, suffix: 'reps', integer: true };
  }
}

const dateInput = (d: Date) => d.toLocaleDateString('en-CA');

export function GoalDialog({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const toast = useToast();
  const me = useMe().data;
  const unit = me?.preferences.unit ?? 'kg';
  const save = useSaveGoal();
  const remove = useDeleteGoal();

  const defaultTarget = (t: GoalType) => {
    if (t === 'weekly_workouts') return String(me?.preferences.weeklyWorkoutGoal ?? 3);
    if (t === 'daily_activity') return String(me?.preferences.dailyActivityGoalMinutes ?? 30);
    if (t === 'target_weight' && me?.targetWeightKg) return String(round(kgToUnit(me.targetWeightKg, unit), 1));
    return '';
  };

  const [type, setType] = useState<GoalType>(goal?.type ?? 'weekly_workouts');
  const [exercise, setExercise] = useState<{ id: string; name: string } | null>(goal?.exerciseId ? { id: goal.exerciseId, name: goal.exerciseName ?? 'Exercise' } : null);
  const [title, setTitle] = useState(goal?.title ?? '');
  const [target, setTarget] = useState(() => (goal ? String(GOAL_META[goal.type].usesWeight ? round(kgToUnit(goal.targetValue, unit), 1) : goal.targetValue) : defaultTarget('weekly_workouts')));
  const [deadline, setDeadline] = useState(goal?.deadline ? dateInput(new Date(goal.deadline)) : '');
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  const needsExercise = type === 'exercise_strength' || type === 'exercise_reps';
  const lim = limits(type, unit);

  const submit = () => {
    const value = parseDecimal(target);
    if (value == null) return setError('Enter a target');
    if (value < lim.min || value > lim.max) return setError(`Enter a value between ${lim.min} and ${lim.max}`);
    if (lim.integer && !Number.isInteger(value)) return setError('Enter a whole number');
    if (needsExercise && !exercise) return setError('Choose an exercise');
    const targetValue = GOAL_META[type].usesWeight ? round(unitToKg(value, unit), 2) : value;
    const deadlineIso = deadline ? new Date(`${deadline}T23:59:59`).toISOString() : null;
    save.mutate(
      goal
        ? { id: goal.id, update: { targetValue, deadline: deadlineIso, ...(title.trim() ? { title: title.trim() } : {}) } }
        : { create: { type, targetValue, deadline: deadlineIso, ...(needsExercise ? { exercise: exercise!.id } : {}), ...(title.trim() ? { title: title.trim() } : {}) } },
      {
        onSuccess: (g) => {
          toast(g.achieved && !g.recurring ? 'Goal already reached!' : goal ? 'Goal updated' : 'Goal created');
          onClose();
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  const setStatus = (status: GoalStatus, message: string) =>
    goal && save.mutate({ id: goal.id, update: { status } }, { onSuccess: () => (toast(message), onClose()), onError: (e) => setError(errorMessage(e)) });

  return (
    <>
      <Dialog
        title={goal ? 'Edit goal' : 'New goal'}
        onClose={onClose}
        footer={
          <>
            {goal && (
              <Button variant="ghost" size="md" className="c-danger sheet__left" loading={remove.isPending} onClick={() => remove.mutate(goal.id, { onSuccess: () => (toast('Goal deleted', 'info'), onClose()), onError: (e) => setError(errorMessage(e)) })}>
                Delete
              </Button>
            )}
            <Button variant="secondary" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button size="md" loading={save.isPending} onClick={submit}>
              {goal ? 'Save' : 'Create goal'}
            </Button>
          </>
        }
      >
        {!goal && (
          <div className="field">
            <span className="t-footnote w6 c2 field-label">Kind of goal</span>
            <div className="goal-types">
              {GOAL_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="goal-type"
                  aria-pressed={type === t}
                  onClick={() => {
                    setType(t);
                    setTarget(defaultTarget(t));
                    setError(null);
                  }}
                >
                  <span className="t-subhead w7">{GOAL_META[t].label}</span>
                  <span className="t-footnote c2">{GOAL_META[t].description}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {needsExercise && (
          <div className="field">
            <span className="t-footnote w6 c2 field-label">Exercise</span>
            {goal ? (
              <span className="t-headline">{exercise?.name}</span>
            ) : (
              <Button variant="secondary" size="md" block onClick={() => setPicking(true)} icon="dumbbell">
                {exercise ? exercise.name : 'Choose an exercise'}
              </Button>
            )}
          </div>
        )}
        <div className="form-row">
          <TextField label="Target" inputMode="decimal" suffix={lim.suffix} value={target} onChange={(e) => (setTarget(e.target.value), setError(null))} />
          <TextField label="Deadline" type="date" value={deadline} min={dateInput(new Date())} onChange={(e) => setDeadline(e.target.value)} hint="Optional" />
        </div>
        <TextField label="Title" placeholder="Optional, we'll write one" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
        {error && (
          <p className="t-footnote c-danger" role="alert">
            {error}
          </p>
        )}
        {goal && goal.status === 'active' && !goal.recurring && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button size="sm" variant="secondary" icon="check" onClick={() => setStatus('completed', 'Goal marked as done')}>
              Mark as done
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setStatus('abandoned', 'Goal archived')}>
              Archive
            </Button>
          </div>
        )}
        {goal && goal.status !== 'active' && (
          <Button size="sm" variant="secondary" icon="repeat" style={{ justifySelf: 'start' }} onClick={() => setStatus('active', 'Goal reactivated')}>
            Make active again
          </Button>
        )}
      </Dialog>
      {picking && (
        <ExercisePicker
          single
          onClose={() => setPicking(false)}
          onPick={(list) => {
            if (list[0]) setExercise({ id: list[0].id, name: list[0].name });
            setPicking(false);
          }}
        />
      )}
    </>
  );
}

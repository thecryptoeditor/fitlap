import { useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router';
import { errorMessage } from '../../api/client';
import type { Workout } from '../../api/types';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { ExercisePicker } from '../../components/workout/ExercisePicker';
import { SetsCard } from '../../components/workout/SetsCard';
import { toPerformed } from '../../components/workout/setFields';
import { Button, Confirm, Empty, ErrorState, Loading, PageHead, TextArea, TextField } from '../../components/ui';
import { draftFromExercise, draftKey, useExerciseDraft, type DraftExercise } from '../../hooks/useExerciseDraft';
import { useUnit } from '../../hooks/useProfile';
import { useSaveWorkout, useWorkout } from '../../hooks/useWorkouts';

export function PlanEditor() {
  const { id } = useParams();
  const q = useWorkout(id);
  if (id && q.isLoading) return <Loading />;
  if (id && !q.data)
    return (
      <div className="page">
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </div>
    );
  return <Editor key={q.data?.id ?? 'new'} workout={q.data ?? null} />;
}

function toDrafts(w: Workout | null): DraftExercise[] {
  return (w?.exercises ?? []).map((e) => ({
    key: draftKey(),
    exerciseId: e.exercise.id,
    name: e.exercise.name,
    category: e.exercise.category,
    type: e.exercise.type,
    restSeconds: e.exercise.restSeconds,
    sets: e.sets.map((s) => toPerformed(s)),
    notes: e.notes,
  }));
}

function Editor({ workout }: { workout: Workout | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const unit = useUnit();
  const save = useSaveWorkout();
  const [name, setName] = useState(workout?.name ?? '');
  const [notes, setNotes] = useState(workout?.notes ?? '');
  const [isTemplate, setIsTemplate] = useState(workout?.isTemplate ?? false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const dirty = useRef(false);
  const saved = useRef(false);
  const markDirty = () => {
    dirty.current = true;
  };
  const { items, actions } = useExerciseDraft(() => toDrafts(workout), markDirty);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => !saved.current && dirty.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current && !saved.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  const onSave = () => {
    if (!name.trim()) return setNameError('Give the plan a name');
    save.mutate(
      {
        id: workout?.id,
        body: {
          name: name.trim(),
          notes,
          isTemplate,
          exercises: items.map((e) => ({ exercise: e.exerciseId, notes: e.notes, sets: e.sets.map(({ reps, weightKg, durationSeconds, restSeconds }) => ({ reps, weightKg, durationSeconds, restSeconds })) })),
        },
      },
      {
        onSuccess: () => {
          saved.current = true;
          toast(workout ? 'Plan updated' : 'Plan created');
          navigate('/app/train');
        },
        onError: (e) => toast(errorMessage(e), 'error'),
      },
    );
  };

  return (
    <div className="page">
      <PageHead
        back={{ to: '/app/train', label: 'Train' }}
        kicker={workout ? 'Edit plan' : 'New plan'}
        title={workout ? workout.name : <>New plan<span className="signal">.</span></>}
        actions={
          <Button variant="primary" icon="check" loading={save.isPending} onClick={onSave}>
            {workout ? 'Save changes' : 'Create plan'}
          </Button>
        }
      />

      <section className="sheet cols-3">
        <div className="cell cell--tight span-2">
          <TextField label="Name" placeholder="e.g. Push day" value={name} maxLength={100} error={nameError} onChange={(e) => (setName(e.target.value), setNameError(null), markDirty())} />
        </div>
        <div className="cell cell--tight" style={{ justifyContent: 'center' }}>
          <label className="check">
            <input type="checkbox" checked={isTemplate} onChange={(e) => (setIsTemplate(e.target.checked), markDirty())} />
            <span>
              Save as a template
              <br />
              <span className="muted" style={{ fontSize: 13 }}>
                A starting point you copy from
              </span>
            </span>
          </label>
        </div>
        <div className="cell cell--tight span-all">
          <TextArea label="Notes" placeholder="Optional" value={notes} maxLength={2000} onChange={(e) => (setNotes(e.target.value), markDirty())} />
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Exercises</h2>
          <span className="label">{items.reduce((n, e) => n + e.sets.length, 0)} target sets</span>
        </div>
        {items.length === 0 ? (
          <Empty title="No exercises yet" action={<Button variant="primary" icon="plus" onClick={() => setPicking(true)}>Add exercises</Button>}>
            Add exercises and set your target reps and weights.
          </Empty>
        ) : (
          items.map((e, i) => (
            <SetsCard
              key={e.key}
              item={e}
              index={i}
              count={items.length}
              unit={unit}
              mode="plan"
              onChangeSet={(si, s) => actions.setSet(e.key, si, s)}
              onToggleSet={() => undefined}
              onAddSet={() => actions.addSet(e.key)}
              onRemoveSet={(si) => actions.removeSet(e.key, si)}
              onNotes={(t) => actions.setNotes(e.key, t)}
              onMove={(d) => actions.move(e.key, d)}
              onRemove={() => actions.remove(e.key)}
            />
          ))
        )}
        {items.length > 0 && (
          <button type="button" className="add-exercise" onClick={() => setPicking(true)}>
            <Icon name="plus" /> Add exercises
          </button>
        )}
      </section>

      {picking && (
        <ExercisePicker
          onClose={() => setPicking(false)}
          onPick={(list) => {
            actions.add(list.map((x) => draftFromExercise(x)));
            setPicking(false);
          }}
        />
      )}
      {blocker.state === 'blocked' && <Confirm title="Discard changes?" message="Your unsaved changes to this plan will be lost." confirmLabel="Discard" danger onConfirm={() => blocker.proceed()} onClose={() => blocker.reset()} />}
    </div>
  );
}

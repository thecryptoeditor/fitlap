import { useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router';
import { errorMessage } from '../../api/client';
import type { Workout } from '../../api/types';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { ExercisePicker } from '../../components/workout/ExercisePicker';
import { SetsCard } from '../../components/workout/SetsCard';
import { toPerformed } from '../../components/workout/setFields';
import { Button, Card, Confirm, EmptyState, ErrorState, ListGroup, ListRow, LoadingState, Screen, SectionHeader, Switch, TextArea, TextField } from '../../components/ui';
import { draftFromExercise, draftKey, useExerciseDraft, type DraftExercise } from '../../hooks/useExerciseDraft';
import { useUnit } from '../../hooks/useProfile';
import { useSaveWorkout, useWorkout } from '../../hooks/useWorkouts';

export function PlanEditor() {
  const { id } = useParams();
  const q = useWorkout(id);
  if (id && q.isLoading) return <LoadingState />;
  if (id && !q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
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
    if (!name.trim()) return setNameError('Give the workout a name');
    save.mutate(
      {
        id: workout?.id,
        body: {
          name: name.trim(),
          notes,
          isTemplate,
          exercises: items.map((e) => ({
            exercise: e.exerciseId,
            notes: e.notes,
            sets: e.sets.map(({ reps, weightKg, durationSeconds, restSeconds }) => ({
              reps,
              weightKg,
              durationSeconds,
              restSeconds,
            })),
          })),
        },
      },
      {
        onSuccess: () => {
          saved.current = true;
          toast(workout ? 'Workout updated' : 'Workout created');
          void navigate('/app/train');
        },
        onError: (e) => toast(errorMessage(e), 'error'),
      },
    );
  };

  return (
    <Screen
      back={{ to: '/app/train', label: 'Workout' }}
      title={workout ? 'Edit workout' : 'New workout'}
      right={
        <Button size="sm" loading={save.isPending} onClick={onSave}>
          Save
        </Button>
      }
    >
      <div className="ws">
        <aside className="ws__side">
          <Card className="form">
            <TextField label="Name" placeholder="e.g. Push day" value={name} maxLength={100} error={nameError} onChange={(e) => (setName(e.target.value), setNameError(null), markDirty())} />
            <TextArea label="Notes" placeholder="Optional" value={notes} maxLength={2000} onChange={(e) => (setNotes(e.target.value), markDirty())} />
          </Card>

          <ListGroup footer="Templates are starting points you copy from. They show under the Templates filter.">
            <ListRow icon="layers" tint="accent" title="Save as template" right={<Switch label="Save as template" checked={isTemplate} onChange={(v) => (setIsTemplate(v), markDirty())} />} />
          </ListGroup>
          {items.length > 0 && (
            <Card className="tiles-3" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="mini-tile">
                <span className="t-headline tnum">{items.length}</span>
                <span className="t-caption c3">Exercises</span>
              </div>
              <div className="mini-tile">
                <span className="t-headline tnum">{items.reduce((n, e) => n + e.sets.length, 0)}</span>
                <span className="t-caption c3">Sets</span>
              </div>
            </Card>
          )}
        </aside>
        <div className="ws__main">
          <section className="stack">
            <SectionHeader title="Exercises" />
            {items.length === 0 ? (
              <Card>
                <EmptyState
                  compact
                  icon="dumbbell"
                  title="No exercises yet"
                  message="Add exercises and set your target reps and weights."
                  action={
                    <Button size="md" icon="plus" onClick={() => setPicking(true)}>
                      Add exercises
                    </Button>
                  }
                />
              </Card>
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
                <Icon name="addCircle" size={20} strokeWidth={2} /> Add exercises
              </button>
            )}
          </section>
        </div>
      </div>

      {picking && (
        <ExercisePicker
          onClose={() => setPicking(false)}
          onPick={(list) => {
            actions.add(list.map((x) => draftFromExercise(x)));
            setPicking(false);
          }}
        />
      )}
      {blocker.state === 'blocked' && (
        <Confirm
          title="Discard changes?"
          message="Your unsaved changes to this workout will be lost."
          confirmLabel="Discard"
          danger
          onConfirm={() => blocker.proceed()}
          onClose={() => blocker.reset()}
        />
      )}
    </Screen>
  );
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router';
import { errorMessage } from '../../api/client';
import type { SessionExerciseInput, WorkoutSession } from '../../api/types';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { ExercisePicker } from '../../components/workout/ExercisePicker';
import { RestTimer, type RestState } from '../../components/workout/RestTimer';
import { SetsCard } from '../../components/workout/SetsCard';
import { Button, Confirm, Empty, ErrorState, Loading, PageHead, TextArea, TextField } from '../../components/ui';
import { draftFromExercise, draftKey, useExerciseDraft, type DraftExercise } from '../../hooks/useExerciseDraft';
import { useNow } from '../../hooks/useNow';
import { useMe } from '../../hooks/useProfile';
import { useCompleteSession, useDeleteSession, useSession, useStartSession, useUpdateSession } from '../../hooks/useWorkouts';
import { formatClock, parseDecimal } from '../../utils/format';

type Mode = 'live' | 'edit' | 'log';

/** /app/session/:id opens a live or finished workout; /app/session/log records a past one. */
export function Session() {
  const { id } = useParams();
  const query = useSession(id ?? '');
  if (!id) return <Editor mode="log" session={null} />;
  if (query.isLoading) return <Loading />;
  if (!query.data)
    return (
      <div className="page">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  return <Editor key={query.data.id} mode={query.data.status === 'in_progress' ? 'live' : 'edit'} session={query.data} />;
}

function toDrafts(session: WorkoutSession | null): DraftExercise[] {
  return (session?.exercises ?? []).map((e) => ({
    key: draftKey(),
    exerciseId: e.exerciseId,
    name: e.exerciseName,
    category: e.category,
    type: e.exerciseType,
    restSeconds: e.sets.find((s) => s.restSeconds != null)?.restSeconds ?? null,
    sets: e.sets,
    notes: e.notes,
  }));
}

const toPayload = (items: DraftExercise[]): SessionExerciseInput[] => items.map((e) => ({ exercise: e.exerciseId, sets: e.sets, notes: e.notes }));
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

function Editor({ mode, session }: { mode: Mode; session: WorkoutSession | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const me = useMe().data;
  const unit = me?.preferences.unit ?? 'kg';
  const defaultRest = me?.preferences.defaultRestSeconds ?? 90;
  const live = mode === 'live';

  const update = useUpdateSession();
  const { mutateAsync: saveSession } = update;
  const complete = useCompleteSession();
  const start = useStartSession();
  const remove = useDeleteSession();

  const [name, setName] = useState(session?.name ?? 'Logged workout');
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [startedAt, setStartedAt] = useState(() => localInput(session ? new Date(session.startedAt) : new Date(Date.now() - 3600_000)));
  const [minutes, setMinutes] = useState(session && !live ? String(Math.round(session.durationSeconds / 60)) : '60');
  const [rest, setRest] = useState<RestState | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'pending' | 'saving' | 'error'>('idle');
  const [picking, setPicking] = useState(false);
  const [confirm, setConfirm] = useState<'discard' | 'finish' | null>(null);

  const dirty = useRef(false);
  const leaving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markDirty = useCallback(() => {
    dirty.current = true;
    if (live) setSaveState('pending');
  }, [live]);

  const { items, actions } = useExerciseDraft(() => toDrafts(session), markDirty);
  const latest = useRef({ items, name, notes });
  useLayoutEffect(() => {
    latest.current = { items, name, notes };
  });

  /* Autosave a live workout a moment after each change. */
  const flush = useCallback(async () => {
    if (!live || !session || !dirty.current) return;
    dirty.current = false;
    setSaveState('saving');
    try {
      const { items: i, name: n, notes: no } = latest.current;
      await saveSession({ id: session.id, body: { name: n.trim() || session.name, notes: no, exercises: toPayload(i) }, silent: true });
      if (!leaving.current) setSaveState(dirty.current ? 'pending' : 'idle');
    } catch {
      if (leaving.current) return;
      dirty.current = true;
      setSaveState('error');
    }
  }, [live, session, saveSession]);
  const flushRef = useRef(flush);
  useLayoutEffect(() => {
    flushRef.current = flush;
  });

  useEffect(() => {
    if (!live || (saveState !== 'pending' && saveState !== 'error')) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flushRef.current(), saveState === 'error' ? 4000 : 1000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [live, saveState, items, name, notes]);

  // Save anything pending when leaving the page or hiding the tab. The workout keeps running.
  useEffect(() => {
    const onHide = () => void flushRef.current();
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      void flushRef.current();
    };
  }, []);

  // Editing or logging: ask before throwing away changes.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => !live && !leaving.current && dirty.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (live) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current && !leaving.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [live]);

  const now = useNow(1000, live);
  const elapsed = session ? Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000)) : 0;
  const doneSets = items.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
  const totalSets = items.reduce((n, e) => n + e.sets.length, 0);

  const toggleSet = (e: DraftExercise, index: number) => {
    const wasDone = e.sets[index]?.completed;
    actions.toggleSet(e.key, index);
    if (live && !wasDone) {
      const seconds = e.sets[index]?.restSeconds ?? e.restSeconds ?? defaultRest;
      if (seconds > 0) setRest({ endsAt: Date.now() + seconds * 1000, total: seconds });
    }
  };

  const discard = () => {
    if (!session) return;
    if (timer.current) clearTimeout(timer.current);
    leaving.current = true;
    dirty.current = false;
    remove.mutate(session.id, {
      onSuccess: () => {
        toast('Workout discarded', 'info');
        navigate('/app/train', { replace: true });
      },
      onError: (err) => {
        leaving.current = false;
        setConfirm(null);
        toast(errorMessage(err), 'error');
      },
    });
  };

  const finish = async () => {
    if (!session) return;
    setConfirm(null);
    if (!doneSets) return toast('Tick off at least one set before finishing, or discard the workout.', 'error');
    if (timer.current) clearTimeout(timer.current);
    try {
      dirty.current = false;
      await saveSession({ id: session.id, body: { name: name.trim() || session.name, notes, exercises: toPayload(items) }, silent: true });
      const res = await complete.mutateAsync({ id: session.id });
      leaving.current = true;
      const prs = res.newRecords.length;
      toast(prs ? `Workout saved. ${prs} new record${prs === 1 ? '' : 's'}!` : 'Workout saved. Nice work.');
      navigate(`/app/history/${session.id}?done=1`, { replace: true });
    } catch (err) {
      dirty.current = true;
      toast(errorMessage(err), 'error');
    }
  };

  const saveRecord = async () => {
    const durationSeconds = Math.round((parseDecimal(minutes) ?? 0) * 60);
    if (!name.trim()) return toast('Give the workout a name', 'error');
    if (!items.length) return toast('Add at least one exercise', 'error');
    if (durationSeconds <= 0) return toast('Enter how long the workout took', 'error');
    const when = new Date(startedAt);
    if (when.getTime() > Date.now()) return toast("The start time can't be in the future", 'error');
    const body = { name: name.trim(), notes, startedAt: when.toISOString(), durationSeconds, exercises: toPayload(items) };
    try {
      if (mode === 'edit' && session) {
        await saveSession({ id: session.id, body });
        leaving.current = true;
        toast('Workout updated');
        navigate(`/app/history/${session.id}`, { replace: true });
      } else {
        const created = await start.mutateAsync({ status: 'completed', ...body });
        leaving.current = true;
        toast(created.records.length ? `Workout logged. ${created.records.length} new records!` : 'Workout logged');
        navigate(`/app/history/${created.id}`, { replace: true });
      }
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const busy = complete.isPending || update.isPending || start.isPending;

  return (
    <div className="page session-page">
      <PageHead
        back={live ? { to: '/app/train', label: 'Train' } : session ? { to: `/app/history/${session.id}`, label: 'Workout' } : { to: '/app/train', label: 'Train' }}
        index={live ? 'LIVE' : undefined}
        kicker={live ? `${doneSets} of ${totalSets} sets done` : mode === 'edit' ? 'Edit workout' : 'Log a past workout'}
        title={live ? <span className="num session-clock">{formatClock(elapsed)}</span> : mode === 'edit' ? 'Edit workout' : 'Log workout'}
        actions={
          live ? (
            <>
              <Button variant="danger" onClick={() => setConfirm('discard')}>
                Discard
              </Button>
              <Button variant="primary" icon="flag" loading={busy} onClick={() => (totalSets > doneSets ? setConfirm('finish') : void finish())}>
                Finish workout
              </Button>
            </>
          ) : (
            <Button variant="primary" icon="check" loading={busy} onClick={() => void saveRecord()}>
              {mode === 'edit' ? 'Save changes' : 'Save workout'}
            </Button>
          )
        }
      />

      <section className="sheet cols-3">
        <div className={`cell cell--tight ${live ? 'span-2' : ''}`}>
          <TextField label="Workout name" value={name} maxLength={100} onChange={(e) => (setName(e.target.value), markDirty())} />
        </div>
        {live ? (
          <div className="cell cell--tight" style={{ justifyContent: 'center' }}>
            <span className={`label ${saveState === 'error' ? 'danger' : ''}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span className="dot" style={{ background: saveState === 'error' ? 'var(--danger)' : saveState === 'idle' ? 'var(--ok)' : 'var(--signal)' }} />
              {saveState === 'error' ? 'Not saved. Retrying' : saveState === 'idle' ? 'All changes saved' : 'Saving'}
            </span>
          </div>
        ) : (
          <>
            <div className="cell cell--tight">
              <TextField label="Started" type="datetime-local" value={startedAt} max={localInput(new Date())} onChange={(e) => (setStartedAt(e.target.value), markDirty())} />
            </div>
            <div className="cell cell--tight">
              <TextField label="Duration" inputMode="decimal" suffix="min" value={minutes} onChange={(e) => (setMinutes(e.target.value.replace(/[^0-9.,]/g, '')), markDirty())} />
            </div>
          </>
        )}
      </section>

      <section className="section">
        {items.length === 0 ? (
          <Empty
            title="No exercises yet"
            action={
              <Button variant="primary" icon="plus" onClick={() => setPicking(true)}>
                Add exercises
              </Button>
            }
          >
            Pick exercises from the library to start logging sets.
          </Empty>
        ) : (
          items.map((e, i) => (
            <SetsCard
              key={e.key}
              item={e}
              index={i}
              count={items.length}
              unit={unit}
              mode={live ? 'live' : 'log'}
              previous={session?.previous[e.exerciseId]?.sets}
              onChangeSet={(si, s) => actions.setSet(e.key, si, s)}
              onToggleSet={(si) => toggleSet(e, si)}
              onAddSet={() => actions.addSet(e.key, !live)}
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
        <TextArea label="Workout notes" placeholder="How did it feel?" value={notes} maxLength={2000} onChange={(e) => (setNotes(e.target.value), markDirty())} />
      </section>

      {live && rest && <RestTimer rest={rest} onChange={setRest} />}
      {picking && (
        <ExercisePicker
          onClose={() => setPicking(false)}
          onPick={(list) => {
            actions.add(list.map((x) => draftFromExercise(x, !live)));
            setPicking(false);
          }}
        />
      )}
      {confirm === 'discard' && (
        <Confirm title="Discard workout?" message="This workout and everything logged in it will be deleted." confirmLabel="Discard" danger busy={remove.isPending} onConfirm={discard} onClose={() => setConfirm(null)} />
      )}
      {confirm === 'finish' && (
        <Confirm
          title="Finish workout?"
          message={`${totalSets - doneSets} unticked set${totalSets - doneSets === 1 ? '' : 's'} will be left out.`}
          confirmLabel="Finish"
          busy={busy}
          onConfirm={() => void finish()}
          onClose={() => setConfirm(null)}
        />
      )}
      {blocker.state === 'blocked' && (
        <Confirm title="Discard changes?" message="Your changes to this workout will be lost." confirmLabel="Discard" danger onConfirm={() => blocker.proceed()} onClose={() => blocker.reset()} />
      )}
    </div>
  );
}

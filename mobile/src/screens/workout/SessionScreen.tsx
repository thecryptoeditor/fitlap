import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseSetsCard, type SetsMode } from '../../components/workout/ExerciseSetsCard';
import { RestTimer, type RestState } from '../../components/workout/RestTimer';
import { AppText, Button, Card, DateField, EmptyState, ErrorState, LoadingState, Screen, TextField, useToast } from '../../components/ui';
import { draftFromPicked, draftKey, useExerciseDraft, usePickedExercises, type DraftExercise } from '../../hooks/useExerciseDraft';
import { useNow } from '../../hooks/useNow';
import { useMe } from '../../hooks/useProfile';
import { useCompleteSession, useDeleteSession, useSession, useStartSession, useUpdateSession } from '../../hooks/useWorkouts';
import type { RootScreenProps } from '../../navigation/types';
import { ApiError, errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import type { SessionExerciseInput, WorkoutSession } from '../../types/api';
import { formatClock, parseDecimal } from '../../utils/format';

type Mode = 'live' | 'edit' | 'log';

/** Route entry: loads the session (if any) and hands it to the editor. */
export function SessionScreen(props: RootScreenProps<'Session'>) {
  const id = props.route.params?.id;
  const query = useSession(id ?? '');

  if (!id) return <SessionEditor {...props} mode="log" session={null} />;
  if (query.isLoading) return <LoadingState />;
  if (!query.data) {
    return (
      <Screen underHeader>
        <ErrorState error={query.error} onRetry={query.refetch} />
      </Screen>
    );
  }
  return <SessionEditor {...props} key={query.data.id} mode={query.data.status === 'in_progress' ? 'live' : 'edit'} session={query.data} />;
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

const restFor = (seconds: number): RestState => ({ endsAt: Date.now() + seconds * 1000, total: seconds });

const toPayload = (items: DraftExercise[]): SessionExerciseInput[] => items.map((e) => ({ exercise: e.exerciseId, sets: e.sets, notes: e.notes }));

function SessionEditor({ navigation, route, mode, session }: RootScreenProps<'Session'> & { mode: Mode; session: WorkoutSession | null }) {
  const { colors } = useTheme();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const me = useMe().data;
  const unit = me?.preferences.unit ?? 'kg';
  const defaultRest = me?.preferences.defaultRestSeconds ?? 90;
  const live = mode === 'live';

  const update = useUpdateSession();
  const { mutateAsync: saveSession } = update;
  const complete = useCompleteSession();
  const start = useStartSession();
  const remove = useDeleteSession();

  const [name, setName] = useState(session?.name ?? 'Logged Workout');
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [startedAt, setStartedAt] = useState(() => (session ? new Date(session.startedAt) : new Date(Date.now() - 3600_000)));
  const [durationText, setDurationText] = useState(session && !live ? String(Math.round(session.durationSeconds / 60)) : '60');
  const [rest, setRest] = useState<RestState | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'pending' | 'saving' | 'error'>('idle');

  // Unsaved-change tracking: live sessions autosave; edit/log ask before leaving.
  const dirty = useRef(false);
  const leaving = useRef(false);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markDirty = useCallback(() => {
    dirty.current = true;
    if (live) setSaveState('pending');
  }, [live]);

  const draft = useExerciseDraft(() => toDrafts(session), markDirty);
  const { items, actions } = draft;
  const latest = useRef({ items, name, notes });
  useLayoutEffect(() => {
    latest.current = { items, name, notes };
  });

  usePickedExercises(route.params?.picked, (list) => actions.add(list.map((p) => draftFromPicked(p, mode !== 'live'))));

  /* ── Autosave (live only) ── */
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
    if (!live || saveState !== 'pending') return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => void flushRef.current(), 1200);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [live, saveState, items, name, notes]);

  // Save whatever is pending when the screen unmounts (the session keeps running).
  useEffect(() => () => void flushRef.current(), []);

  // Edit/log: confirm before throwing away changes.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (live || leaving.current || !dirty.current) return;
        e.preventDefault();
        Alert.alert('Discard changes?', 'Your changes to this workout will be lost.', [
          { text: 'Keep editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(e.data.action) },
        ]);
      }),
    [navigation, live],
  );

  /* ── Header ── */
  const now = useNow(1000, live);
  const elapsed = session ? Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000)) : 0;

  const discard = useCallback(() => {
    if (!session) return;
    Alert.alert('Discard workout?', 'This workout and everything logged in it will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
          leaving.current = true;
          dirty.current = false;
          remove.mutate(session.id, {
            onSuccess: () => {
              leaving.current = true;
              dirty.current = false;
              toast('Workout discarded', 'info');
              navigation.goBack();
            },
            onError: (err) => {
              leaving.current = false;
              toast(errorMessage(err), 'error');
            },
          });
        },
      },
    ]);
  }, [session, remove, toast, navigation]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: live ? formatClock(elapsed) : mode === 'edit' ? 'Edit Workout' : 'Log Workout',
      headerRight: live
        ? () => (
            <Pressable onPress={discard} hitSlop={10} accessibilityRole="button" accessibilityLabel="Discard workout">
              <AppText variant="body" color="danger">
                Discard
              </AppText>
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, live, mode, elapsed, discard]);

  /* ── Set actions ── */
  const toggleSet = (e: DraftExercise, index: number) => {
    const wasDone = e.sets[index]?.completed;
    actions.toggleSet(e.key, index);
    if (live && !wasDone) {
      const seconds = e.sets[index]?.restSeconds ?? e.restSeconds ?? defaultRest;
      if (seconds > 0) setRest(restFor(seconds));
    }
  };

  /* ── Save / finish ── */
  const durationSeconds = Math.round((parseDecimal(durationText) ?? 0) * 60);
  const busy = complete.isPending || update.isPending || start.isPending;

  const finish = async () => {
    if (!session) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    const done = items.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
    if (!done) {
      Alert.alert('No sets completed', 'Tick off at least one set before finishing, or discard the workout.');
      return;
    }
    try {
      dirty.current = false;
      await saveSession({ id: session.id, body: { name: name.trim() || session.name, notes, exercises: toPayload(items) }, silent: true });
      const res = await complete.mutateAsync({ id: session.id });
      leaving.current = true;
      const prs = res.newRecords.length;
      toast(prs ? `Workout saved · ${prs} new PR${prs === 1 ? '' : 's'} 🏆` : 'Workout saved 💪');
      navigation.replace('SessionDetail', { id: session.id, justFinished: true });
    } catch (err) {
      dirty.current = true;
      toast(errorMessage(err), 'error');
    }
  };

  const confirmFinish = () => {
    const unticked = items.reduce((n, e) => n + e.sets.filter((s) => !s.completed).length, 0);
    if (!unticked) return void finish();
    Alert.alert('Finish workout?', `${unticked} unticked set${unticked === 1 ? '' : 's'} will be discarded.`, [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Finish', onPress: () => void finish() },
    ]);
  };

  const saveRecord = async () => {
    if (!name.trim()) return toast('Give the workout a name', 'error');
    if (!items.length) return toast('Add at least one exercise', 'error');
    if (durationSeconds <= 0) return toast('Enter how long the workout took', 'error');
    try {
      const body = { name: name.trim(), notes, startedAt: startedAt.toISOString(), durationSeconds, exercises: toPayload(items) };
      if (mode === 'edit' && session) {
        await saveSession({ id: session.id, body });
        leaving.current = true;
        toast('Workout updated');
        navigation.goBack();
      } else {
        const created = await start.mutateAsync({ status: 'completed', ...body });
        leaving.current = true;
        toast(created.records.length ? `Workout logged · ${created.records.length} new PRs 🏆` : 'Workout logged');
        navigation.replace('SessionDetail', { id: created.id });
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : errorMessage(err), 'error');
    }
  };

  const setsMode: SetsMode = live ? 'live' : 'log';
  const doneSets = items.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
  const totalSets = items.reduce((n, e) => n + e.sets.length, 0);

  return (
    <View style={styles.flex}>
      <Screen
        underHeader
        keyboard
        footer={
          live ? (
            <Button title="Finish workout" icon="flag" onPress={confirmFinish} loading={busy} />
          ) : (
            <Button title={mode === 'edit' ? 'Save changes' : 'Save workout'} icon="checkmark" onPress={() => void saveRecord()} loading={busy} />
          )
        }
      >
        <View style={styles.meta}>
          <TextField
            label="Workout name"
            value={name}
            onChangeText={(t) => {
              setName(t);
              markDirty();
            }}
            maxLength={100}
          />
          {live ? (
            <View style={styles.liveRow}>
              <Ionicons name={saveState === 'error' ? 'cloud-offline-outline' : 'cloud-done-outline'} size={14} color={saveState === 'error' ? colors.danger : colors.textTertiary} />
              <AppText variant="caption" color={saveState === 'error' ? 'danger' : 'textTertiary'}>
                {saveState === 'error' ? 'Not saved — will retry' : saveState === 'idle' ? 'All changes saved' : 'Saving…'} · {doneSets}/{totalSets} sets done
              </AppText>
            </View>
          ) : (
            <View style={styles.twoCol}>
              <View style={styles.flex}>
                <DateField
                  label="Date"
                  value={startedAt}
                  maximumDate={new Date()}
                  onChange={(d) => {
                    setStartedAt(d);
                    markDirty();
                  }}
                />
              </View>
              <View style={styles.duration}>
                <TextField
                  label="Duration"
                  value={durationText}
                  onChangeText={(t) => {
                    setDurationText(t.replace(/[^0-9.,]/g, ''));
                    markDirty();
                  }}
                  keyboardType="decimal-pad"
                  suffix="min"
                />
              </View>
            </View>
          )}
        </View>

        {items.length === 0 ? (
          <Card>
            <EmptyState compact icon="barbell-outline" title="No exercises yet" message="Add exercises from the library to start logging sets." />
          </Card>
        ) : (
          items.map((e) => (
            <ExerciseSetsCard
              key={e.key}
              name={e.name}
              category={e.category}
              type={e.type}
              sets={e.sets}
              notes={e.notes}
              unit={unit}
              mode={setsMode}
              previous={session?.previous[e.exerciseId]?.sets}
              onChangeSet={(i, s) => actions.setSet(e.key, i, s)}
              onToggleSet={(i) => toggleSet(e, i)}
              onAddSet={() => actions.addSet(e.key, !live)}
              onRemoveSet={(i) => actions.removeSet(e.key, i)}
              onChangeNotes={(t) => actions.setNotes(e.key, t)}
              onMenu={() => draft.showMenu(e)}
            />
          ))
        )}

        <Button title="Add exercises" icon="add-circle-outline" variant="secondary" onPress={() => navigation.navigate('ExercisePicker', { target: 'Session' })} />

        <TextField
          label="Workout notes"
          value={notes}
          onChangeText={(t) => {
            setNotes(t);
            markDirty();
          }}
          placeholder="How did it feel?"
          multiline
          maxLength={2000}
          style={styles.notes}
        />
      </Screen>

      {live && rest && (
        <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { bottom: insets.bottom + 92 }]}>
          <RestTimer rest={rest} onChange={setRest} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  meta: { gap: 12 },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 4 },
  twoCol: { flexDirection: 'row', gap: 12 },
  duration: { width: 130 },
  notes: { minHeight: 70, textAlignVertical: 'top' },
});

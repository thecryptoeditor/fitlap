import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { ExerciseSetsCard } from '../../components/workout/ExerciseSetsCard';
import { toPerformed } from '../../components/workout/setFields';
import { AppText, Button, Card, EmptyState, ErrorState, LoadingState, Screen, TextField, useToast } from '../../components/ui';
import { draftFromPicked, draftKey, useExerciseDraft, usePickedExercises, type DraftExercise } from '../../hooks/useExerciseDraft';
import { useUnit } from '../../hooks/useProfile';
import { useSaveWorkout, useWorkout } from '../../hooks/useWorkouts';
import type { RootScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import type { Workout } from '../../types/api';

/** Create or edit a workout plan / template. */
export function WorkoutEditorScreen(props: RootScreenProps<'WorkoutEditor'>) {
  const id = props.route.params?.id;
  const query = useWorkout(id);
  if (id && query.isLoading) return <LoadingState />;
  if (id && (query.error || !query.data)) {
    return (
      <Screen underHeader>
        <ErrorState error={query.error} onRetry={query.refetch} />
      </Screen>
    );
  }
  return <Editor {...props} workout={query.data ?? null} />;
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

function Editor({ navigation, route, workout }: RootScreenProps<'WorkoutEditor'> & { workout: Workout | null }) {
  const { colors } = useTheme();
  const toast = useToast();
  const unit = useUnit();
  const save = useSaveWorkout();

  const [name, setName] = useState(workout?.name ?? '');
  const [notes, setNotes] = useState(workout?.notes ?? '');
  const [isTemplate, setIsTemplate] = useState(workout?.isTemplate ?? false);
  const [nameError, setNameError] = useState<string | null>(null);
  const dirty = useRef(false);
  const saved = useRef(false);
  const markDirty = () => {
    dirty.current = true;
  };

  const draft = useExerciseDraft(() => toDrafts(workout), markDirty);
  const { items, actions } = draft;
  usePickedExercises(route.params?.picked, (list) => actions.add(list.map((p) => draftFromPicked(p))));

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (saved.current || !dirty.current) return;
        e.preventDefault();
        Alert.alert('Discard changes?', 'Your unsaved changes to this workout will be lost.', [
          { text: 'Keep editing', style: 'cancel' },
          { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(e.data.action) },
        ]);
      }),
    [navigation],
  );

  const onSave = () => {
    if (!name.trim()) {
      setNameError('Give the workout a name');
      return;
    }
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
            sets: e.sets.map(({ reps, weightKg, durationSeconds, restSeconds }) => ({ reps, weightKg, durationSeconds, restSeconds })),
          })),
        },
      },
      {
        onSuccess: () => {
          saved.current = true;
          toast(workout ? 'Workout updated' : 'Workout created');
          navigation.goBack();
        },
        onError: (e) => toast(errorMessage(e), 'error'),
      },
    );
  };

  return (
    <Screen underHeader keyboard footer={<Button title={workout ? 'Save changes' : 'Create workout'} icon="checkmark" onPress={onSave} loading={save.isPending} />}>
      <View style={styles.meta}>
        <TextField
          label="Name"
          placeholder="e.g. Push Day"
          value={name}
          error={nameError}
          maxLength={100}
          onChangeText={(t) => {
            setName(t);
            setNameError(null);
            markDirty();
          }}
        />
        <TextField
          label="Notes"
          placeholder="Optional"
          value={notes}
          multiline
          maxLength={2000}
          onChangeText={(t) => {
            setNotes(t);
            markDirty();
          }}
        />
        <Card style={styles.switchRow}>
          <View style={styles.flex}>
            <AppText variant="callout" weight="600">
              Save as template
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Templates are listed separately for quick reuse.
            </AppText>
          </View>
          <Switch
            value={isTemplate}
            onValueChange={(v) => {
              setIsTemplate(v);
              markDirty();
            }}
            trackColor={{ true: colors.primary }}
            accessibilityLabel="Save as template"
          />
        </Card>
      </View>

      {items.length === 0 ? (
        <Card>
          <EmptyState compact icon="list-outline" title="No exercises yet" message="Add exercises and set target weights and reps for each set." />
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
            mode="plan"
            onChangeSet={(i, s) => actions.setSet(e.key, i, s)}
            onAddSet={() => actions.addSet(e.key)}
            onRemoveSet={(i) => actions.removeSet(e.key, i)}
            onChangeNotes={(t) => actions.setNotes(e.key, t)}
            onMenu={() => draft.showMenu(e)}
          />
        ))
      )}

      <Button title="Add exercises" icon="add-circle-outline" variant="secondary" onPress={() => navigation.navigate('ExercisePicker', { target: 'WorkoutEditor' })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  meta: { gap: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
});

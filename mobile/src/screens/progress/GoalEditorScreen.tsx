import { Ionicons } from '@expo/vector-icons';
import React, { useLayoutEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';
import { AppText, Button, Card, DateField, ErrorState, LoadingState, PressableScale, Screen, TextField, useToast } from '../../components/ui';
import { usePickedExercises } from '../../hooks/useExerciseDraft';
import { useMe } from '../../hooks/useProfile';
import { useDeleteGoal, useGoal, useSaveGoal } from '../../hooks/useProgress';
import type { PickedExercise, RootScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import { GOAL_TYPES, type Goal, type GoalStatus, type GoalType, type WeightUnit } from '../../types/api';
import { kgToUnit, parseDecimal, round, unitToKg } from '../../utils/format';
import { GOAL_META, goalValue } from '../../utils/goals';

/** Target limits in the unit the user types (weights converted from the kg limits the API enforces). */
function limits(type: GoalType, unit: WeightUnit): { min: number; max: number; suffix: string; integer: boolean } {
  const kg = (v: number) => round(kgToUnit(v, unit), 0);
  switch (type) {
    case 'target_weight':
      return { min: kg(20), max: kg(500), suffix: unit, integer: false };
    case 'exercise_strength':
      return { min: kg(1), max: kg(1000), suffix: unit, integer: false };
    case 'weekly_workouts':
      return { min: 1, max: 14, suffix: 'workouts / week', integer: true };
    case 'daily_activity':
      return { min: 5, max: 600, suffix: 'min / day', integer: true };
    case 'exercise_reps':
      return { min: 1, max: 1000, suffix: 'reps', integer: true };
  }
}

export function GoalEditorScreen(props: RootScreenProps<'GoalEditor'>) {
  const id = props.route.params?.id;
  const goal = useGoal(id);
  if (id && goal.isLoading) return <LoadingState />;
  if (id && (goal.error || !goal.data)) {
    return (
      <Screen underHeader>
        <ErrorState error={goal.error} onRetry={goal.refetch} />
      </Screen>
    );
  }
  return <GoalForm {...props} goal={goal.data ?? null} />;
}

function GoalForm({ navigation, route, goal }: RootScreenProps<'GoalEditor'> & { goal: Goal | null }) {
  const { colors, radius } = useTheme();
  const toast = useToast();
  const me = useMe().data;
  const unit = me?.preferences.unit ?? 'kg';
  const save = useSaveGoal();
  const remove = useDeleteGoal();

  const [type, setType] = useState<GoalType>(goal?.type ?? route.params?.type ?? 'weekly_workouts');
  const [exercise, setExercise] = useState<{ id: string; name: string } | null>(goal?.exerciseId ? { id: goal.exerciseId, name: goal.exerciseName ?? 'Exercise' } : null);
  const [title, setTitle] = useState(goal?.title ?? '');
  const [hasDeadline, setHasDeadline] = useState(!!goal?.deadline);
  const [deadline, setDeadline] = useState<Date>(() => (goal?.deadline ? new Date(goal.deadline) : new Date(Date.now() + 30 * 86_400_000)));
  const initialTarget = () => {
    if (goal) return String(GOAL_META[goal.type].usesWeight ? round(kgToUnit(goal.targetValue, unit), 1) : goal.targetValue);
    if (type === 'target_weight' && me?.targetWeightKg) return String(round(kgToUnit(me.targetWeightKg, unit), 1));
    if (type === 'weekly_workouts') return String(me?.preferences.weeklyWorkoutGoal ?? 3);
    if (type === 'daily_activity') return String(me?.preferences.dailyActivityGoalMinutes ?? 30);
    return '';
  };
  const [target, setTarget] = useState(initialTarget);
  const [error, setError] = useState<string | null>(null);

  const needsExercise = type === 'exercise_strength' || type === 'exercise_reps';
  const lim = limits(type, unit);

  usePickedExercises(route.params?.picked, (list: PickedExercise[]) => {
    const p = list[0];
    if (p) setExercise({ id: p.id, name: p.name });
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityRole="button">
          <AppText variant="body" color="primary">
            Cancel
          </AppText>
        </Pressable>
      ),
    });
  }, [navigation]);

  const pickType = (t: GoalType) => {
    setType(t);
    setError(null);
    if (t === 'weekly_workouts') setTarget(String(me?.preferences.weeklyWorkoutGoal ?? 3));
    else if (t === 'daily_activity') setTarget(String(me?.preferences.dailyActivityGoalMinutes ?? 30));
    else if (t === 'target_weight' && me?.targetWeightKg) setTarget(String(round(kgToUnit(me.targetWeightKg, unit), 1)));
    else setTarget('');
  };

  const onSave = () => {
    const value = parseDecimal(target);
    if (value == null) return setError('Enter a target');
    if (value < lim.min || value > lim.max) return setError(`Enter a value between ${lim.min} and ${lim.max}`);
    if (lim.integer && !Number.isInteger(value)) return setError('Enter a whole number');
    if (needsExercise && !exercise) return setError('Choose an exercise');
    const targetValue = GOAL_META[type].usesWeight ? round(unitToKg(value, unit), 2) : value;
    const deadlineIso = hasDeadline ? deadline.toISOString() : null;

    save.mutate(
      goal
        ? { id: goal.id, update: { targetValue, deadline: deadlineIso, ...(title.trim() ? { title: title.trim() } : {}) } }
        : { create: { type, targetValue, deadline: deadlineIso, ...(needsExercise ? { exercise: exercise!.id } : {}), ...(title.trim() ? { title: title.trim() } : {}) } },
      {
        onSuccess: (g) => {
          toast(g.achieved && !g.recurring ? 'Goal already achieved 🎉' : goal ? 'Goal updated' : 'Goal created');
          navigation.goBack();
        },
        onError: (e) => toast(errorMessage(e), 'error'),
      },
    );
  };

  const setStatus = (status: GoalStatus, message: string) =>
    goal &&
    save.mutate(
      { id: goal.id, update: { status } },
      {
        onSuccess: () => {
          toast(message);
          navigation.goBack();
        },
        onError: (e) => toast(errorMessage(e), 'error'),
      },
    );

  const onDelete = () =>
    goal &&
    Alert.alert('Delete goal?', 'It will be removed from your goals and history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          remove.mutate(goal.id, {
            onSuccess: () => {
              toast('Goal deleted', 'info');
              navigation.goBack();
            },
            onError: (e) => toast(errorMessage(e), 'error'),
          }),
      },
    ]);

  return (
    <Screen underHeader keyboard footer={<Button title={goal ? 'Save goal' : 'Create goal'} icon="checkmark" onPress={onSave} loading={save.isPending} />}>
      {goal ? (
        <Card style={styles.current}>
          <Ionicons name={GOAL_META[goal.type].icon} size={22} color={colors.primary} />
          <View style={styles.flex}>
            <AppText variant="caption" color="textSecondary">
              {GOAL_META[goal.type].label}
              {goal.exerciseName ? ` · ${goal.exerciseName}` : ''}
            </AppText>
            <AppText variant="headline">
              {goalValue(goal.type, goal.currentValue, unit, goal.unit)} of {goalValue(goal.type, goal.targetValue, unit, goal.unit)} · {goal.progressPercent ?? 0}%
            </AppText>
          </View>
        </Card>
      ) : (
        <View style={styles.types}>
          <AppText variant="footnote" weight="600" color="textSecondary" style={styles.label}>
            Goal type
          </AppText>
          {GOAL_TYPES.map((t) => {
            const on = t === type;
            return (
              <PressableScale
                key={t}
                onPress={() => pickType(t)}
                haptic
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[styles.type, { borderRadius: radius.lg, backgroundColor: on ? colors.primarySoft : colors.surface, borderColor: on ? colors.primary : 'transparent' }]}
              >
                <Ionicons name={GOAL_META[t].icon} size={22} color={on ? colors.primary : colors.textSecondary} />
                <View style={styles.flex}>
                  <AppText variant="callout" weight="700">
                    {GOAL_META[t].label}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">
                    {GOAL_META[t].description}
                  </AppText>
                </View>
                <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? colors.primary : colors.textTertiary} />
              </PressableScale>
            );
          })}
        </View>
      )}

      {needsExercise && !goal && (
        <View style={styles.field}>
          <AppText variant="footnote" weight="600" color="textSecondary" style={styles.label}>
            Exercise
          </AppText>
          <Pressable
            onPress={() => navigation.navigate('ExercisePicker', { target: 'GoalEditor', single: true })}
            accessibilityRole="button"
            style={[styles.picker, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}
          >
            <Ionicons name="barbell-outline" size={18} color={colors.textTertiary} />
            <AppText variant="body" color={exercise ? 'text' : 'textTertiary'} style={styles.flex}>
              {exercise?.name ?? 'Choose an exercise'}
            </AppText>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </Pressable>
        </View>
      )}

      <TextField
        label="Target"
        value={target}
        onChangeText={(t) => {
          setTarget(t.replace(/[^0-9.,]/g, ''));
          setError(null);
        }}
        keyboardType={lim.integer ? 'number-pad' : 'decimal-pad'}
        suffix={lim.suffix}
        error={error}
        hint={type === 'target_weight' && me?.currentWeightKg ? `Currently ${goalValue('target_weight', me.currentWeightKg, unit)}` : undefined}
      />

      <TextField label="Name (optional)" placeholder={goal ? undefined : 'A name is generated if left empty'} value={title} onChangeText={setTitle} maxLength={100} />

      <Card style={styles.switchRow}>
        <View style={styles.flex}>
          <AppText variant="callout" weight="600">
            Deadline
          </AppText>
          <AppText variant="caption" color="textSecondary">
            Optional target date
          </AppText>
        </View>
        <Switch value={hasDeadline} onValueChange={setHasDeadline} trackColor={{ true: colors.primary }} accessibilityLabel="Set a deadline" />
      </Card>
      {hasDeadline && <DateField label="Deadline" value={deadline} minimumDate={new Date()} onChange={setDeadline} />}

      {goal && (
        <View style={styles.actions}>
          {goal.status === 'active' && !goal.recurring && <Button title="Mark as achieved" icon="checkmark-circle-outline" variant="secondary" size="md" onPress={() => setStatus('completed', 'Goal achieved 🎉')} />}
          {goal.status === 'active' ? (
            <Button title="Set aside" icon="pause-circle-outline" variant="secondary" size="md" onPress={() => setStatus('abandoned', 'Goal set aside')} />
          ) : (
            <Button title="Make active again" icon="play-circle-outline" variant="secondary" size="md" onPress={() => setStatus('active', 'Goal reactivated')} />
          )}
          <Button title="Delete goal" variant="ghost" size="md" onPress={onDelete} loading={remove.isPending} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  label: { marginLeft: 4 },
  types: { gap: 8 },
  type: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1.5 },
  field: { gap: 6 },
  picker: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, minHeight: 52 },
  current: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  actions: { gap: 8 },
});

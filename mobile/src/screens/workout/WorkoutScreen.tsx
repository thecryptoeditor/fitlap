import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActionSheetIOS, Alert, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CATEGORY_META } from '../../components/exercise/categoryMeta';
import { SessionCard } from '../../components/workout/SessionCard';
import { AppText, Badge, Button, Card, EmptyState, ErrorState, PressableScale, Screen, SectionHeader, SegmentedControl, Skeleton, useToast } from '../../components/ui';
import { useNow } from '../../hooks/useNow';
import { useUnit } from '../../hooks/useProfile';
import { useActiveSession, useDeleteWorkout, useDuplicateWorkout, useSessionHistory, useStartSession, useWorkouts } from '../../hooks/useWorkouts';
import type { TabScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import type { Workout, WorkoutSession } from '../../types/api';
import { formatClock, relativeDay } from '../../utils/format';
import { alertIfSessionActive } from './activeSessionAlert';

type Filter = 'all' | 'workouts' | 'templates';

export function WorkoutScreen({ navigation }: TabScreenProps<'WorkoutTab'>) {
  const { colors } = useTheme();
  const toast = useToast();
  const unit = useUnit();
  const [filter, setFilter] = useState<Filter>('all');

  const active = useActiveSession();
  const workouts = useWorkouts(filter === 'all' ? undefined : filter === 'templates');
  const history = useSessionHistory(3);
  const start = useStartSession();
  const duplicate = useDuplicateWorkout();
  const remove = useDeleteWorkout();

  // A session may have been finished or discarded on another screen.
  useFocusEffect(
    useCallback(() => {
      void active.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const resume = (id: string) => navigation.navigate('Session', { id });

  const startSession = (body: Parameters<typeof start.mutate>[0]) =>
    start.mutate(body, {
      onSuccess: (s) => navigation.navigate('Session', { id: s.id }),
      onError: (e) => {
        if (!alertIfSessionActive(e, resume)) toast(errorMessage(e), 'error');
      },
    });

  const openWorkoutMenu = (w: Workout) =>
    ActionSheetIOS.showActionSheetWithOptions(
      { title: w.name, options: ['Start workout', 'Edit', 'Duplicate', 'Delete', 'Cancel'], destructiveButtonIndex: 3, cancelButtonIndex: 4 },
      (i) => {
        if (i === 0) startSession({ workoutId: w.id });
        if (i === 1) navigation.navigate('WorkoutEditor', { id: w.id });
        if (i === 2) duplicate.mutate(w.id, { onSuccess: () => toast('Workout duplicated'), onError: (e) => toast(errorMessage(e), 'error') });
        if (i === 3)
          Alert.alert(`Delete "${w.name}"?`, 'Your workout history is kept; only this plan is removed.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(w.id, { onSuccess: () => toast('Workout deleted', 'info'), onError: (e) => toast(errorMessage(e), 'error') }) },
          ]);
      },
    );

  const refreshing = workouts.isRefetching || history.isRefetching;
  const onRefresh = () => {
    void active.refetch();
    void workouts.refetch();
    void history.refetch();
  };
  const recent = history.data?.pages[0]?.items ?? [];

  return (
    <Screen
      title="Workout"
      subtitle="Plan, start and log your sessions"
      refreshing={refreshing}
      onRefresh={onRefresh}
      headerRight={
        <View style={styles.headerIcons}>
          <Pressable onPress={() => navigation.navigate('Calendar')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Workout calendar">
            <Ionicons name="calendar-outline" size={28} color={colors.primary} />
          </Pressable>
          <Pressable onPress={() => navigation.navigate('WorkoutEditor')} hitSlop={10} accessibilityRole="button" accessibilityLabel="New workout plan">
            <Ionicons name="add-circle" size={34} color={colors.primary} />
          </Pressable>
        </View>
      }
    >
      {active.data ? (
        <Animated.View entering={FadeInDown.duration(350)}>
          <ActiveSessionBanner session={active.data} onPress={() => resume(active.data!.id)} />
        </Animated.View>
      ) : (
        <Animated.View entering={FadeInDown.duration(350)} style={styles.quickRow}>
          <Button title="Start empty workout" icon="play" onPress={() => startSession({ name: 'Quick Workout' })} loading={start.isPending} style={styles.flex} />
        </Animated.View>
      )}
      <Animated.View entering={FadeInDown.delay(40).duration(350)}>
        <Button title="Log a past workout" icon="create-outline" variant="secondary" size="md" onPress={() => navigation.navigate('Session')} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(80).duration(350)} style={styles.section}>
        <SectionHeader title="My workouts" actionLabel="New" onAction={() => navigation.navigate('WorkoutEditor')} />
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'workouts', label: 'Workouts' },
            { value: 'templates', label: 'Templates' },
          ]}
        />
        {workouts.isLoading ? (
          <>
            <Skeleton height={96} radius={20} />
            <Skeleton height={96} radius={20} />
          </>
        ) : workouts.error ? (
          <Card>
            <ErrorState compact error={workouts.error} onRetry={workouts.refetch} />
          </Card>
        ) : !workouts.data?.length ? (
          <Card>
            <EmptyState
              compact
              icon="list-outline"
              title={filter === 'templates' ? 'No templates yet' : 'No workouts yet'}
              message={filter === 'templates' ? 'Save a plan as a template, or save a finished workout as one from its detail screen.' : 'Build a routine once, then start it with one tap.'}
              actionLabel="Create workout"
              onAction={() => navigation.navigate('WorkoutEditor')}
            />
          </Card>
        ) : (
          workouts.data.map((w) => <WorkoutCard key={w.id} workout={w} onPress={() => openWorkoutMenu(w)} onStart={() => startSession({ workoutId: w.id })} />)
        )}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120).duration(350)} style={styles.section}>
        <SectionHeader title="History" actionLabel={recent.length ? 'See all' : undefined} onAction={() => navigation.navigate('WorkoutHistory')} />
        {history.isLoading ? (
          <Skeleton height={120} radius={20} />
        ) : recent.length === 0 ? (
          <Card>
            <EmptyState compact icon="time-outline" title="No history yet" message="Finished workouts appear here with sets, reps and volume." />
          </Card>
        ) : (
          recent.map((s) => <SessionCard key={s.id} session={s} unit={unit} onPress={() => navigation.navigate('SessionDetail', { id: s.id })} />)
        )}
      </Animated.View>
    </Screen>
  );
}

function ActiveSessionBanner({ session, onPress }: { session: WorkoutSession; onPress: () => void }) {
  const { colors, radius } = useTheme();
  const now = useNow(1000);
  const elapsed = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000));
  const done = session.exercises.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
  return (
    <PressableScale onPress={onPress} haptic accessibilityLabel={`Resume ${session.name}`} style={[styles.banner, { backgroundColor: colors.primary, borderRadius: radius.xl }]}>
      <View style={styles.flex}>
        <AppText variant="overline" color="onPrimary" style={styles.dim}>
          Workout in progress
        </AppText>
        <AppText variant="title3" weight="800" color="onPrimary" numberOfLines={1}>
          {session.name}
        </AppText>
        <AppText variant="footnote" color="onPrimary" style={styles.dim}>
          {formatClock(elapsed)} · {session.exercises.length} exercises · {done} sets done
        </AppText>
      </View>
      <View style={[styles.resume, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
        <Ionicons name="play" size={22} color={colors.onPrimary} />
      </View>
    </PressableScale>
  );
}

function WorkoutCard({ workout, onPress, onStart }: { workout: Workout; onPress: () => void; onStart: () => void }) {
  const { colors } = useTheme();
  const cat = workout.categories[0];
  return (
    <Card onPress={onPress} accessibilityLabel={`${workout.name} options`} style={styles.workout}>
      <View style={[styles.wIcon, { backgroundColor: colors.primarySoft }]}>
        <MaterialCommunityIcons name={cat ? CATEGORY_META[cat].icon : 'clipboard-list-outline'} size={22} color={colors.primary} />
      </View>
      <View style={styles.flex}>
        <View style={styles.wTitle}>
          <AppText variant="headline" numberOfLines={1} style={styles.shrink}>
            {workout.name}
          </AppText>
          {workout.isTemplate && <Badge label="Template" tone="accent" />}
        </View>
        <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
          {workout.exercises.length ? workout.exercises.map((e) => e.exercise.name).join(' · ') : 'No exercises yet'}
        </AppText>
        <AppText variant="caption" color="textTertiary">
          {workout.exerciseCount} exercises · {workout.setCount} sets{workout.lastPerformedAt ? ` · last ${relativeDay(workout.lastPerformedAt).toLowerCase()}` : ''}
        </AppText>
      </View>
      <Pressable onPress={onStart} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Start ${workout.name}`} style={[styles.play, { backgroundColor: colors.primary }]}>
        <Ionicons name="play" size={16} color={colors.onPrimary} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerIcons: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  shrink: { flexShrink: 1 },
  quickRow: { flexDirection: 'row', gap: 12 },
  section: { gap: 10 },
  banner: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 12 },
  dim: { opacity: 0.85 },
  resume: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  workout: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  wIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  wTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  play: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});

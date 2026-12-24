import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CATEGORY_META } from '../../../components/exercise/categoryMeta';
import { AppText, Card, EmptyState, ErrorState, SectionHeader, Skeleton } from '../../../components/ui';
import { useUnit } from '../../../hooks/useProfile';
import { useRecords } from '../../../hooks/useProgress';
import { useTheme } from '../../../theme/ThemeProvider';
import type { BestWorkout, RecordsOverview, WeightUnit } from '../../../types/api';
import { formatDuration, formatVolume, longDate, relativeDay } from '../../../utils/format';
import { recordValue } from '../../../utils/records';

export function RecordsPanel() {
  const navigation = useNavigation();
  const unit = useUnit();
  const { data, error, isLoading, refetch } = useRecords();

  if (isLoading) {
    return (
      <>
        <Skeleton height={180} radius={20} />
        <Skeleton height={260} radius={20} />
      </>
    );
  }
  if (error || !data) {
    return (
      <Card>
        <ErrorState compact error={error} onRetry={refetch} />
      </Card>
    );
  }
  if (data.summary.totalWorkouts === 0) {
    return (
      <Card>
        <EmptyState
          compact
          icon="trophy-outline"
          title="No records yet"
          message="Your personal bests are tracked automatically every time you finish a workout."
          actionLabel="Start a workout"
          onAction={() => navigation.navigate('Main', { screen: 'WorkoutTab' })}
        />
      </Card>
    );
  }

  return (
    <View style={styles.gap}>
      <Animated.View entering={FadeInDown.duration(300)}>
        <Milestones data={data} unit={unit} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(60).duration(300)}>
        <SectionHeader title="Best workouts" />
        <View style={styles.best}>
          <BestWorkoutCard title="Most volume" value={(w) => formatVolume(w.totalVolumeKg, unit)} workout={data.bestWorkouts.mostVolume} onPress={(id) => navigation.navigate('SessionDetail', { id })} />
          <BestWorkoutCard title="Longest" value={(w) => formatDuration(w.durationSeconds)} workout={data.bestWorkouts.longest} onPress={(id) => navigation.navigate('SessionDetail', { id })} />
          <BestWorkoutCard title="Most sets" value={(w) => `${w.totalSets} sets`} workout={data.bestWorkouts.mostSets} onPress={(id) => navigation.navigate('SessionDetail', { id })} />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120).duration(300)}>
        <SectionHeader title="Personal bests" actionLabel={data.summary.personalRecords ? 'Achievements' : undefined} onAction={() => navigation.navigate('RecordHistory')} />
        <View style={styles.list}>
          {data.exercises.map((e) => (
            <ExerciseBests key={e.exerciseId} entry={e} unit={unit} onPress={() => navigation.navigate('ExerciseProgress', { id: e.exerciseId, name: e.exerciseName })} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

function Milestones({ data, unit }: { data: RecordsOverview; unit: WeightUnit }) {
  const { colors } = useTheme();
  const s = data.summary;
  const items = [
    { icon: 'dumbbell' as const, label: 'Workouts', value: String(s.totalWorkouts) },
    { icon: 'weight' as const, label: 'Total volume', value: formatVolume(s.totalVolumeKg, unit) },
    { icon: 'timer-outline' as const, label: 'Time trained', value: formatDuration(s.totalDurationSeconds) },
    { icon: 'trophy-outline' as const, label: 'PRs set', value: String(s.personalRecords) },
    { icon: 'fire' as const, label: 'Longest streak', value: `${s.longestDayStreak} day${s.longestDayStreak === 1 ? '' : 's'}` },
    { icon: 'calendar-range' as const, label: 'Best week run', value: `${s.longestWeekStreak} wk` },
  ];
  return (
    <Card style={styles.card}>
      <View style={styles.rowBetween}>
        <AppText variant="headline">All-time</AppText>
        {s.firstWorkoutAt && (
          <AppText variant="caption" color="textTertiary">
            Since {longDate(s.firstWorkoutAt)}
          </AppText>
        )}
      </View>
      <View style={styles.milestones}>
        {items.map((m) => (
          <View key={m.label} style={[styles.milestone, { backgroundColor: colors.surfaceAlt }]}>
            <MaterialCommunityIcons name={m.icon} size={18} color={colors.primary} />
            <AppText variant="subhead" weight="800" numberOfLines={1} adjustsFontSizeToFit>
              {m.value}
            </AppText>
            <AppText variant="caption" color="textTertiary" numberOfLines={1}>
              {m.label}
            </AppText>
          </View>
        ))}
      </View>
      {s.currentDayStreak > 1 && (
        <AppText variant="footnote" weight="600" color="primary">
          🔥 {s.currentDayStreak}-day streak going
        </AppText>
      )}
    </Card>
  );
}

function BestWorkoutCard({ title, workout, value, onPress }: { title: string; workout: BestWorkout | null; value: (w: BestWorkout) => string; onPress: (id: string) => void }) {
  if (!workout) return null;
  return (
    <Card onPress={() => onPress(workout.id)} style={styles.bestCard} accessibilityLabel={`${title}: ${workout.name}`}>
      <AppText variant="caption" color="textTertiary">
        {title}
      </AppText>
      <AppText variant="headline" weight="800" numberOfLines={1} adjustsFontSizeToFit>
        {value(workout)}
      </AppText>
      <AppText variant="caption" color="textSecondary" numberOfLines={1}>
        {workout.name} · {relativeDay(workout.startedAt)}
      </AppText>
    </Card>
  );
}

function ExerciseBests({ entry, unit, onPress }: { entry: RecordsOverview['exercises'][number]; unit: WeightUnit; onPress: () => void }) {
  const { colors } = useTheme();
  const r = entry.records;
  const chips = [
    r.max_weight && { label: 'Heaviest', value: recordValue('max_weight', r.max_weight.value, unit), sub: r.max_weight.reps ? `× ${r.max_weight.reps}` : '' },
    r.estimated_1rm && { label: 'Est. 1RM', value: recordValue('estimated_1rm', r.estimated_1rm.value, unit), sub: '' },
    r.max_reps && { label: 'Most reps', value: String(r.max_reps.value), sub: '' },
    r.max_volume && { label: 'Volume', value: recordValue('max_volume', r.max_volume.value, unit), sub: '' },
  ].filter(Boolean) as { label: string; value: string; sub: string }[];
  return (
    <Card onPress={onPress} style={styles.card} accessibilityLabel={`${entry.exerciseName} personal bests`}>
      <View style={styles.exHeader}>
        <View style={[styles.exIcon, { backgroundColor: colors.warningSoft }]}>
          <MaterialCommunityIcons name={entry.category ? CATEGORY_META[entry.category].icon : 'trophy'} size={18} color={colors.warning} />
        </View>
        <View style={styles.flex}>
          <AppText variant="headline" numberOfLines={1}>
            {entry.exerciseName}
          </AppText>
          <AppText variant="caption" color="textTertiary">
            Last best {relativeDay(entry.lastAchievedAt).toLowerCase()}
          </AppText>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
      </View>
      <View style={styles.chips}>
        {chips.map((c) => (
          <View key={c.label} style={styles.chip}>
            <AppText variant="caption" color="textTertiary">
              {c.label}
            </AppText>
            <AppText variant="subhead" weight="700" numberOfLines={1} adjustsFontSizeToFit>
              {c.value}
              {c.sub ? (
                <AppText variant="caption" color="textSecondary">
                  {' '}
                  {c.sub}
                </AppText>
              ) : null}
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 20 },
  card: { gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  milestones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  milestone: { width: '31.5%', flexGrow: 1, alignItems: 'center', gap: 2, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 14 },
  best: { flexDirection: 'row', gap: 8 },
  bestCard: { flex: 1, gap: 2, padding: 12 },
  list: { gap: 10 },
  exHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', gap: 8 },
  chip: { flex: 1, gap: 1 },
});

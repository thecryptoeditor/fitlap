import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BarChart } from '../../../components/charts/BarChart';
import { CATEGORY_META } from '../../../components/exercise/categoryMeta';
import { AppText, Card, EmptyState, ErrorState, ProgressBar, SectionHeader, SegmentedControl, Skeleton, StatCard } from '../../../components/ui';
import { useUnit } from '../../../hooks/useProfile';
import { usePerformedExercises, useWorkoutAnalytics } from '../../../hooks/useProgress';
import { categoryGradients } from '../../../theme/colors';
import { useTheme } from '../../../theme/ThemeProvider';
import type { AnalyticsRange, PeriodBucket, WeightUnit, WorkoutAnalytics } from '../../../types/api';
import { formatDuration, formatVolume, kgToUnit, relativeDay, weightValue } from '../../../utils/format';

const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: '4w', label: '4W' },
  { value: '12w', label: '12W' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1Y' },
  { value: 'all', label: 'All' },
];

type Metric = 'workouts' | 'duration' | 'volume' | 'sets';

export function AnalyticsPanel() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const unit = useUnit();
  const [range, setRange] = useState<AnalyticsRange>('12w');
  const { data, error, isLoading, refetch, isPlaceholderData } = useWorkoutAnalytics(range);

  if (isLoading) {
    return (
      <>
        <Skeleton height={36} radius={12} />
        <Skeleton height={240} radius={20} />
        <Skeleton height={200} radius={20} />
      </>
    );
  }
  if (!data) {
    return (
      <Card>
        <ErrorState compact error={error} onRetry={refetch} />
      </Card>
    );
  }

  return (
    <View style={[styles.gap, isPlaceholderData && styles.dimmed]}>
      <SegmentedControl options={RANGES} value={range} onChange={setRange} />
      {data.totals.workouts === 0 ? (
        <Card>
          <EmptyState
            compact
            icon="analytics-outline"
            title="No workouts in this period"
            message="Finish or log workouts to see frequency, volume and muscle-group analytics."
            actionLabel="Go to workouts"
            onAction={() => navigation.navigate('Main', { screen: 'WorkoutTab' })}
          />
        </Card>
      ) : (
        <>
          <Animated.View entering={FadeInDown.duration(300)} style={styles.grid}>
            <View style={styles.gridRow}>
              <StatCard icon="dumbbell" label="Workouts" value={String(data.totals.workouts)} caption={`${data.averages.workoutsPerWeek}/week · ${data.averages.workoutsPerMonth}/month`} />
              <StatCard icon="timer-outline" label="Time" value={formatDuration(data.totals.durationSeconds)} caption={`${formatDuration(data.averages.durationSecondsPerWorkout)} avg`} tint={colors.success} />
            </View>
            <View style={styles.gridRow}>
              <StatCard icon="weight" label="Volume" value={formatVolume(data.totals.volumeKg, unit).split(' ')[0]} unit={unit} caption={`${formatVolume(data.averages.volumeKgPerWorkout, unit)} avg`} tint={colors.accent} />
              <StatCard icon="layers-outline" label="Sets · Reps" value={`${data.totals.sets}`} unit={`· ${data.totals.reps}`} caption="Completed" tint={colors.warning} />
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(60).duration(300)}>
            <TrendCard data={data} unit={unit} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(100).duration(300)}>
            <ConsistencyCard data={data} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(140).duration(300)}>
            <MuscleGroups data={data} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(180).duration(300)}>
            <Card style={styles.card}>
              <AppText variant="headline">Training days</AppText>
              <AppText variant="footnote" color="textSecondary">
                Workouts by day of the week
              </AppText>
              <BarChart data={data.weekdays.map((d) => ({ key: d.label, label: d.label.charAt(0), value: d.workouts }))} height={140} formatValue={(v) => `${v} workouts`} />
            </Card>
          </Animated.View>
        </>
      )}

      <Animated.View entering={FadeInDown.delay(220).duration(300)}>
        <ExerciseList unit={unit} onOpen={(id, name) => navigation.navigate('ExerciseProgress', { id, name })} />
      </Animated.View>
    </View>
  );
}

/** Workouts / duration / volume / sets per week (or per month for long ranges). */
function TrendCard({ data, unit }: { data: WorkoutAnalytics; unit: WeightUnit }) {
  const { colors } = useTheme();
  const [metric, setMetric] = useState<Metric>('workouts');
  const monthly = data.weeks.length > 16;
  const buckets: (PeriodBucket & { key: string })[] = monthly ? data.months.map((m) => ({ ...m, key: m.month })) : data.weeks.map((w) => ({ ...w, key: w.weekStart }));
  const every = Math.ceil(buckets.length / 8); // keep axis labels readable

  const value = (b: PeriodBucket) =>
    metric === 'workouts' ? b.workouts : metric === 'duration' ? Math.round(b.durationSeconds / 60) : metric === 'volume' ? Math.round(kgToUnit(b.volumeKg, unit)) : b.sets;
  const format = (v: number) => (metric === 'workouts' ? `${v} workouts` : metric === 'duration' ? `${v} min` : metric === 'volume' ? `${v.toLocaleString()} ${unit}` : `${v} sets`);
  const bars = useMemo(
    () =>
      buckets.map((b, i) => ({
        key: b.key,
        label: i % every === 0 || i === buckets.length - 1 ? (monthly ? b.label : b.label.split(' ')[1]) : '',
        value: value(b),
        highlight: i === buckets.length - 1,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [buckets, metric, unit, every, monthly],
  );

  return (
    <Card style={styles.card}>
      <View>
        <AppText variant="headline">{monthly ? 'Per month' : 'Per week'}</AppText>
        <AppText variant="footnote" color="textSecondary">
          Tap a bar for its value
        </AppText>
      </View>
      <SegmentedControl
        value={metric}
        onChange={setMetric}
        options={[
          { value: 'workouts', label: 'Workouts' },
          { value: 'duration', label: 'Time' },
          { value: 'volume', label: 'Volume' },
          { value: 'sets', label: 'Sets' },
        ]}
      />
      <BarChart
        data={bars}
        height={170}
        color={metric === 'volume' ? colors.accent : colors.primary}
        goal={metric === 'workouts' && !monthly ? data.consistency.weeklyGoal : undefined}
        formatValue={format}
      />
      {metric === 'workouts' && !monthly && (
        <AppText variant="caption" color="textTertiary">
          Dashed line: weekly goal of {data.consistency.weeklyGoal}
        </AppText>
      )}
    </Card>
  );
}

function ConsistencyCard({ data }: { data: WorkoutAnalytics }) {
  const { colors } = useTheme();
  const c = data.consistency;
  const tiles = [
    { label: 'Current streak', value: `${c.currentWeekStreak} wk`, icon: 'fire' as const, tint: colors.streak },
    { label: 'Longest streak', value: `${c.longestWeekStreak} wk`, icon: 'trophy-outline' as const, tint: colors.warning },
    { label: 'Day streak', value: `${c.currentDayStreak} d`, icon: 'calendar-check' as const, tint: colors.success },
  ];
  return (
    <Card style={styles.card}>
      <View style={styles.rowBetween}>
        <AppText variant="headline">Consistency</AppText>
        <AppText variant="headline" weight="800" color="primary">
          {c.percent}%
        </AppText>
      </View>
      <ProgressBar progress={c.percent} />
      <AppText variant="footnote" color="textSecondary">
        Trained in {c.activeWeeks} of {c.weeks} weeks · hit your goal of {c.weeklyGoal}/week in {c.weeksMeetingGoal}
      </AppText>
      <View style={styles.tiles}>
        {tiles.map((t) => (
          <View key={t.label} style={[styles.tile, { backgroundColor: colors.surfaceAlt }]}>
            <MaterialCommunityIcons name={t.icon} size={18} color={t.tint} />
            <AppText variant="headline" weight="800">
              {t.value}
            </AppText>
            <AppText variant="caption" color="textTertiary" numberOfLines={1}>
              {t.label}
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

function MuscleGroups({ data }: { data: WorkoutAnalytics }) {
  const top = data.muscleGroups;
  return (
    <Card style={styles.card}>
      <AppText variant="headline">Most trained muscle groups</AppText>
      <AppText variant="footnote" color="textSecondary">
        Share of completed sets
      </AppText>
      {top.map((m) => (
        <View key={m.category} style={styles.muscle}>
          <View style={styles.rowBetween}>
            <View style={styles.muscleName}>
              <MaterialCommunityIcons name={CATEGORY_META[m.category].icon} size={16} color={categoryGradients[m.category][0]} />
              <AppText variant="subhead" weight="600">
                {CATEGORY_META[m.category].label}
              </AppText>
            </View>
            <AppText variant="caption" color="textSecondary">
              {m.sets} sets · {m.sessions} workouts · {m.percent}%
            </AppText>
          </View>
          <ProgressBar progress={(m.sets / top[0].sets) * 100} height={6} color={categoryGradients[m.category][0]} />
        </View>
      ))}
    </Card>
  );
}

/** Exercises performed, each opening its progression screen. */
function ExerciseList({ unit, onOpen }: { unit: WeightUnit; onOpen: (id: string, name: string) => void }) {
  const { colors } = useTheme();
  const { data, isLoading } = usePerformedExercises();
  if (isLoading || !data?.length) return null;
  return (
    <View>
      <SectionHeader title="Exercise progress" />
      <View style={styles.exList}>
        {data.slice(0, 12).map((e) => (
          <Card key={e.exerciseId} onPress={() => onOpen(e.exerciseId, e.name)} style={styles.exRow} accessibilityLabel={`${e.name} progress`}>
            <View style={[styles.exIcon, { backgroundColor: colors.primarySoft }]}>
              <MaterialCommunityIcons name={CATEGORY_META[e.category].icon} size={18} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <AppText variant="subhead" weight="700" numberOfLines={1}>
                {e.name}
              </AppText>
              <AppText variant="caption" color="textTertiary">
                {e.sessions} workouts · last {relativeDay(e.lastPerformedAt).toLowerCase()}
              </AppText>
            </View>
            {e.maxWeightKg != null && (
              <AppText variant="subhead" weight="700">
                {weightValue(e.maxWeightKg, unit)} {unit}
              </AppText>
            )}
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
          </Card>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 20 },
  dimmed: { opacity: 0.6 },
  grid: { gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  card: { gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 10, borderRadius: 14 },
  muscle: { gap: 6 },
  muscleName: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  exList: { gap: 8 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  exIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});

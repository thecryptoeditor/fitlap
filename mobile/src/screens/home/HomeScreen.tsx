import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BarChart } from '../../components/charts/BarChart';
import { LineChart } from '../../components/charts/LineChart';
import { CATEGORY_META } from '../../components/exercise/categoryMeta';
import {
  AppText,
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  PressableScale,
  ProgressBar,
  ProgressRing,
  Screen,
  SectionHeader,
  Skeleton,
  StatCard,
} from '../../components/ui';
import { useDashboard } from '../../hooks/useDashboard';
import type { TabScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import type { Dashboard, WeightUnit } from '../../types/api';
import {
  firstName,
  formatDuration,
  formatVolume,
  formatWeightDelta,
  greeting,
  kgToUnit,
  relativeDay,
  round,
  shortDate,
  weightValue,
} from '../../utils/format';

export function HomeScreen({ navigation }: TabScreenProps<'HomeTab'>) {
  const { colors } = useTheme();
  const { data, error, isLoading, refetch, isRefetching } = useDashboard();

  // Refresh when returning to the tab (e.g. after logging something elsewhere).
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  if (isLoading) return <HomeSkeleton />;
  if (!data) {
    return (
      <Screen>
        <ErrorState error={error} onRetry={refetch} />
      </Screen>
    );
  }

  const unit = data.user.unit;
  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="subhead" color="textSecondary">
            {greeting()},
          </AppText>
          <AppText variant="title1" numberOfLines={1}>
            {firstName(data.user.name)} 👋
          </AppText>
        </View>
        <Pressable onPress={() => navigation.navigate('ProfileTab')} accessibilityLabel="Open profile" hitSlop={6}>
          <Avatar name={data.user.name} uri={data.user.avatarUrl} size={46} />
        </Pressable>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(60).duration(400)}>
        <WeightCard data={data} unit={unit} onPress={() => navigation.navigate('ProgressTab')} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120).duration(400)} style={styles.quickRow}>
        <QuickAction icon="add-circle" label="Start workout" onPress={() => navigation.navigate('WorkoutTab')} primary />
        <QuickAction icon="scale-outline" label="Log weight" onPress={() => navigation.navigate('WeightEntry')} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(180).duration(400)} style={styles.grid}>
        <View style={styles.gridRow}>
          <StatCard
            icon="calendar-check"
            label="This week"
            value={`${data.week.workouts}`}
            unit={`/ ${data.week.goal}`}
            caption={data.week.workouts >= data.week.goal ? 'Weekly goal reached 🎉' : `${data.week.goal - data.week.workouts} to go`}
            captionTone={data.week.workouts >= data.week.goal ? 'success' : 'neutral'}
          />
          <StatCard icon="weight" label="Volume" value={formatVolume(data.totals.volumeKg, unit).split(' ')[0]} unit={unit} caption="Total lifted" tint={colors.accent} />
        </View>
        <View style={styles.gridRow}>
          <StatCard icon="dumbbell" label="Workouts" value={`${data.totals.workouts}`} caption={`${formatDuration(data.totals.durationSeconds)} trained`} tint={colors.success} />
          <StatCard icon="trophy-outline" label="Records" value={`${data.totals.personalRecords}`} caption="Personal bests" tint={colors.warning} />
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(240).duration(400)}>
        <WeeklyActivity data={data} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).duration(400)}>
        <DailyGoals data={data} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(360).duration(400)}>
        <RecentActivity data={data} unit={unit} onStart={() => navigation.navigate('WorkoutTab')} onOpen={(id) => navigation.navigate('SessionDetail', { id })} />
      </Animated.View>
    </Screen>
  );
}

function WeightCard({ data, unit, onPress }: { data: Dashboard; unit: WeightUnit; onPress: () => void }) {
  const { colors } = useTheme();
  const w = data.weight;
  const [scrub, setScrub] = useState<{ value: number; date: Date } | null>(null);
  const trend = useMemo(() => w.trend.map((p) => ({ date: new Date(p.date), value: round(kgToUnit(p.weightKg, unit), 1) })), [w.trend, unit]);

  if (w.currentKg == null) {
    return (
      <Card>
        <EmptyState compact icon="scale-outline" title="Track your weight" message="Add your current and target weight to see your progress here." actionLabel="Get started" onAction={onPress} />
      </Card>
    );
  }

  const diff = w.differenceKg;
  const diffText =
    diff == null ? 'Set a target weight' : Math.abs(diff) < 0.05 ? 'Target reached!' : `${formatWeightDelta(-diff, unit).replace(/^[+−]/, '')} to ${diff > 0 ? 'lose' : 'gain'}`;

  return (
    <Card onPress={onPress} accessibilityLabel="Weight progress">
      <View style={styles.weightTop}>
        <View style={styles.flex}>
          <AppText variant="overline" color="textTertiary">
            {scrub ? shortDate(scrub.date) : 'Current weight'}
          </AppText>
          <View style={styles.valueRow}>
            <AppText variant="metric">{scrub ? scrub.value.toFixed(1) : weightValue(w.currentKg, unit)}</AppText>
            <AppText variant="headline" color="textSecondary">
              {unit}
            </AppText>
          </View>
          <View style={styles.weightMeta}>
            {w.change30dKg != null && (
              <View style={[styles.pill, { backgroundColor: w.change30dKg <= 0 ? colors.successSoft : colors.warningSoft }]}>
                <Ionicons name={w.change30dKg <= 0 ? 'trending-down' : 'trending-up'} size={14} color={w.change30dKg <= 0 ? colors.success : colors.warning} />
                <AppText variant="caption" weight="700" color={w.change30dKg <= 0 ? 'success' : 'warning'}>
                  {formatWeightDelta(w.change30dKg, unit)} · 30d
                </AppText>
              </View>
            )}
            {w.bmi != null && (
              <AppText variant="caption" color="textSecondary">
                BMI {w.bmi}
              </AppText>
            )}
          </View>
        </View>
        {w.progressPercent != null && (
          <ProgressRing progress={w.progressPercent} size={78} strokeWidth={8}>
            <AppText variant="headline" weight="800">
              {w.progressPercent}%
            </AppText>
          </ProgressRing>
        )}
      </View>

      <View style={styles.chart}>
        <LineChart
          data={trend}
          height={140}
          target={w.targetKg != null ? { value: round(kgToUnit(w.targetKg, unit), 1), label: `Target ${weightValue(w.targetKg, unit)}` } : null}
          formatValue={(v) => v.toFixed(1)}
          formatDate={shortDate}
          emptyMessage="Log weight to see your trend"
          onSelect={(p) => setScrub(p ? { value: p.value, date: p.date } : null)}
        />
      </View>

      <View style={styles.weightFooter}>
        <AppText variant="footnote" color="textSecondary">
          Target <AppText variant="footnote" weight="700">{w.targetKg != null ? `${weightValue(w.targetKg, unit)} ${unit}` : '—'}</AppText>
        </AppText>
        <AppText variant="footnote" weight="700" color={diff != null && Math.abs(diff) < 0.05 ? 'success' : 'primary'}>
          {diffText}
        </AppText>
      </View>
    </Card>
  );
}

function QuickAction({ icon, label, onPress, primary }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; primary?: boolean }) {
  const { colors, radius } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityLabel={label}
      style={[styles.quick, { borderRadius: radius.lg, backgroundColor: primary ? colors.primary : colors.surface }]}
    >
      <Ionicons name={icon} size={22} color={primary ? colors.onPrimary : colors.primary} />
      <AppText variant="subhead" weight="700" color={primary ? 'onPrimary' : 'text'}>
        {label}
      </AppText>
    </PressableScale>
  );
}

function WeeklyActivity({ data }: { data: Dashboard }) {
  const { colors } = useTheme();
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const bars = data.week.days.map((d) => ({ key: d.date, label: d.label.charAt(0), value: Math.round(d.durationSeconds / 60), highlight: d.date === todayKey }));
  const activeDays = data.week.days.filter((d) => d.workouts > 0).length;
  return (
    <Card>
      <View style={styles.cardHeader}>
        <View>
          <AppText variant="headline">Weekly activity</AppText>
          <AppText variant="footnote" color="textSecondary">
            {activeDays} active {activeDays === 1 ? 'day' : 'days'} · {formatDuration(data.week.durationSeconds)}
          </AppText>
        </View>
        <MaterialCommunityIcons name="fire" size={24} color={colors.streak} />
      </View>
      <BarChart data={bars} height={150} formatValue={(v) => `${v} min`} emptyMessage="No workouts this week yet" />
    </Card>
  );
}

function DailyGoals({ data }: { data: Dashboard }) {
  const { colors } = useTheme();
  const done = data.dailyGoals.filter((g) => g.current >= g.target).length;
  return (
    <View>
      <SectionHeader title="Today's goals" />
      <Card style={styles.goals}>
        <AppText variant="footnote" color="textSecondary">
          {done} of {data.dailyGoals.length} completed
        </AppText>
        {data.dailyGoals.map((g) => {
          const complete = g.current >= g.target;
          return (
            <View key={g.key} style={styles.goalRow}>
              <Ionicons name={complete ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={complete ? colors.success : colors.textTertiary} />
              <View style={styles.flex}>
                <View style={styles.goalText}>
                  <AppText variant="subhead" weight="600">
                    {g.label}
                  </AppText>
                  {g.unit ? (
                    <AppText variant="caption" color="textSecondary">
                      {g.current}/{g.target} {g.unit}
                    </AppText>
                  ) : null}
                </View>
                {g.target > 1 && <ProgressBar progress={(g.current / g.target) * 100} height={6} color={complete ? colors.success : colors.primary} />}
              </View>
            </View>
          );
        })}
      </Card>
    </View>
  );
}

function RecentActivity({ data, unit, onStart, onOpen }: { data: Dashboard; unit: WeightUnit; onStart: () => void; onOpen: (id: string) => void }) {
  const { colors } = useTheme();
  return (
    <View>
      <SectionHeader title="Recent activity" />
      {data.recentActivities.length === 0 ? (
        <Card>
          <EmptyState compact icon="barbell-outline" title="No workouts yet" message="Your completed workouts will appear here." actionLabel="Start a workout" onAction={onStart} />
        </Card>
      ) : (
        <View style={styles.recent}>
          {data.recentActivities.map((a) => {
            const cat = a.categories[0];
            return (
              <Card key={a.id} style={styles.activity} onPress={() => onOpen(a.id)} accessibilityLabel={`${a.name}, ${relativeDay(a.startedAt)}`}>
                <View style={[styles.activityIcon, { backgroundColor: colors.primarySoft }]}>
                  <MaterialCommunityIcons name={cat ? CATEGORY_META[cat].icon : 'dumbbell'} size={22} color={colors.primary} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="headline" numberOfLines={1}>
                    {a.name}
                  </AppText>
                  <AppText variant="footnote" color="textSecondary">
                    {relativeDay(a.startedAt)} · {formatDuration(a.durationSeconds)} · {a.exerciseCount} exercises
                  </AppText>
                </View>
                <View style={styles.activityRight}>
                  <AppText variant="subhead" weight="700">
                    {formatVolume(a.totalVolumeKg, unit)}
                  </AppText>
                  <AppText variant="caption" color="textTertiary">
                    {a.totalSets} sets
                  </AppText>
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </View>
  );
}

function HomeSkeleton() {
  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <View style={[styles.flex, { gap: 8 }]}>
          <Skeleton width={120} height={14} />
          <Skeleton width={180} height={28} />
        </View>
        <Skeleton width={46} height={46} radius={23} />
      </View>
      <Skeleton height={280} radius={20} />
      <View style={styles.quickRow}>
        <Skeleton height={56} radius={16} style={styles.flex} />
        <Skeleton height={56} radius={16} style={styles.flex} />
      </View>
      <View style={styles.gridRow}>
        <Skeleton height={118} radius={20} style={styles.flex} />
        <Skeleton height={118} radius={20} style={styles.flex} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  weightTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 2 },
  weightMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  chart: { marginTop: 16, marginHorizontal: -4 },
  weightFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  quickRow: { flexDirection: 'row', gap: 12 },
  quick: { flex: 1, height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  grid: { gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  goals: { gap: 14 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalText: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  recent: { gap: 10 },
  activity: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  activityIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  activityRight: { alignItems: 'flex-end' },
});

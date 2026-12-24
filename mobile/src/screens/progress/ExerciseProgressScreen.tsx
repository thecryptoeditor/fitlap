import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LineChart } from '../../components/charts/LineChart';
import { describeSet } from '../../components/workout/setFields';
import { AppText, Button, Card, EmptyState, ErrorState, LoadingState, Screen, SectionHeader, SegmentedControl } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useExerciseProgress } from '../../hooks/useProgress';
import type { RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import type { AnalyticsRange, ExerciseProgress, WeightUnit } from '../../types/api';
import { formatClock, kgToUnit, longDate, relativeDay, round, shortDate } from '../../utils/format';
import { recordValue } from '../../utils/records';

type Metric = 'e1rm' | 'weight' | 'volume' | 'reps' | 'duration';

const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: '12w', label: '12W' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1Y' },
  { value: 'all', label: 'All' },
];

/** Strength / volume progression, bests and history for one exercise. */
export function ExerciseProgressScreen({ navigation, route }: RootScreenProps<'ExerciseProgress'>) {
  const unit = useUnit();
  const [range, setRange] = useState<AnalyticsRange>('all');
  const { data, error, isLoading, refetch, isPlaceholderData } = useExerciseProgress(route.params.id, range);

  if (isLoading) return <LoadingState />;
  if (error || !data) {
    const notFound = (error as { status?: number })?.status === 404;
    return (
      <Screen underHeader>
        {notFound ? (
          <EmptyState icon="barbell-outline" title="No history yet" message="Finish a workout with this exercise to start tracking its progress." />
        ) : (
          <ErrorState error={error} onRetry={refetch} />
        )}
      </Screen>
    );
  }

  const cardio = data.type === 'cardio';
  return (
    <Screen underHeader onRefresh={refetch}>
      <Animated.View entering={FadeInDown.duration(300)} style={styles.summary}>
        <SummaryTiles data={data} />
      </Animated.View>

      {!cardio && (
        <Animated.View entering={FadeInDown.delay(60).duration(300)}>
          <BestsCard data={data} unit={unit} />
        </Animated.View>
      )}

      <Animated.View entering={FadeInDown.delay(100).duration(300)} style={isPlaceholderData && styles.dimmed}>
        <ProgressChart data={data} unit={unit} range={range} onRange={setRange} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(140).duration(300)}>
        <SectionHeader title="History" />
        <View style={styles.history}>
          {[...data.points].reverse().map((p) => (
            <Card key={p.sessionId} style={styles.historyRow} onPress={() => navigation.navigate('SessionDetail', { id: p.sessionId })} accessibilityLabel={`${p.sessionName}, ${longDate(p.date)}`}>
              <View style={styles.flex}>
                <AppText variant="subhead" weight="700">
                  {longDate(p.date)}
                </AppText>
                <AppText variant="caption" color="textTertiary" numberOfLines={1}>
                  {p.sessionName} · {p.sets} sets
                </AppText>
              </View>
              <View style={styles.right}>
                <AppText variant="subhead" weight="700">
                  {cardio
                    ? [p.durationSeconds ? formatClock(p.durationSeconds) : null, p.distanceKm ? `${p.distanceKm} km` : null].filter(Boolean).join(' · ') || '—'
                    : p.bestSet
                      ? describeSet({ reps: p.bestSet.reps, weightKg: p.bestSet.weightKg, durationSeconds: null, distanceKm: null }, data.type, unit)
                      : '—'}
                </AppText>
                {!cardio && p.estimated1rmKg != null && (
                  <AppText variant="caption" color="textSecondary">
                    e1RM {round(kgToUnit(p.estimated1rmKg, unit), 1)} {unit}
                  </AppText>
                )}
              </View>
            </Card>
          ))}
        </View>
      </Animated.View>

      <Button title="View exercise" icon="information-circle-outline" variant="secondary" onPress={() => navigation.navigate('ExerciseDetail', { id: data.exerciseId, name: data.name ?? undefined })} />
    </Screen>
  );
}

function SummaryTiles({ data }: { data: ExerciseProgress }) {
  const { colors } = useTheme();
  const s = data.summary;
  const change = (v: number | null) => (v == null ? '—' : `${v > 0 ? '+' : ''}${v}%`);
  const tiles = [
    { label: 'Workouts', value: String(s.totalSessions) },
    { label: 'Per week', value: String(s.perWeek) },
    { label: data.type === 'cardio' ? 'Last done' : 'Strength', value: data.type === 'cardio' ? (s.lastPerformedAt ? relativeDay(s.lastPerformedAt) : '—') : change(s.strengthChangePercent) },
    { label: 'Volume', value: change(s.volumeChangePercent) },
  ];
  return (
    <>
      {tiles.map((t) => (
        <View key={t.label} style={[styles.tile, { backgroundColor: colors.surface }]}>
          <AppText variant="headline" weight="800" numberOfLines={1} adjustsFontSizeToFit>
            {t.value}
          </AppText>
          <AppText variant="caption" color="textTertiary">
            {t.label}
          </AppText>
        </View>
      ))}
    </>
  );
}

function BestsCard({ data, unit }: { data: ExerciseProgress; unit: WeightUnit }) {
  const { colors } = useTheme();
  const r = data.records;
  const rows = [
    r.maxWeight && { label: 'Heaviest weight', value: recordValue('max_weight', r.maxWeight.value, unit), sub: r.maxWeight.reps ? `× ${r.maxWeight.reps} reps` : '', at: r.maxWeight.achievedAt },
    r.estimated1rm && { label: 'Est. 1-rep max', value: recordValue('estimated_1rm', r.estimated1rm.value, unit), sub: '', at: r.estimated1rm.achievedAt },
    r.maxReps && { label: 'Most reps', value: recordValue('max_reps', r.maxReps.value, unit), sub: '', at: r.maxReps.achievedAt },
    r.maxVolume && { label: 'Best volume', value: recordValue('max_volume', r.maxVolume.value, unit), sub: 'one workout', at: r.maxVolume.achievedAt },
  ].filter(Boolean) as { label: string; value: string; sub: string; at: string }[];
  if (!rows.length) return null;
  return (
    <Card style={styles.card}>
      <AppText variant="headline">Personal bests</AppText>
      {rows.map((row) => (
        <View key={row.label} style={styles.bestRow}>
          <MaterialCommunityIcons name="trophy" size={18} color={colors.warning} />
          <View style={styles.flex}>
            <AppText variant="subhead" weight="600">
              {row.label}
            </AppText>
            <AppText variant="caption" color="textTertiary">
              {shortDate(row.at)}
              {row.sub ? ` · ${row.sub}` : ''}
            </AppText>
          </View>
          <AppText variant="headline" weight="800">
            {row.value}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

function ProgressChart({ data, unit, range, onRange }: { data: ExerciseProgress; unit: WeightUnit; range: AnalyticsRange; onRange: (r: AnalyticsRange) => void }) {
  const { colors } = useTheme();
  const cardio = data.type === 'cardio';
  const loaded = data.points.some((p) => p.maxWeightKg);
  const metrics: { value: Metric; label: string }[] = cardio
    ? [{ value: 'duration', label: 'Duration' }]
    : loaded
      ? [
          { value: 'e1rm', label: 'Est. 1RM' },
          { value: 'weight', label: 'Max weight' },
          { value: 'volume', label: 'Volume' },
          { value: 'reps', label: 'Reps' },
        ]
      : [{ value: 'reps', label: 'Best set reps' }];
  const [metric, setMetric] = useState<Metric>(metrics[0].value);
  const active = metrics.some((m) => m.value === metric) ? metric : metrics[0].value;

  const points = useMemo(
    () =>
      data.points
        .map((p) => {
          const raw =
            active === 'e1rm' ? p.estimated1rmKg : active === 'weight' ? p.maxWeightKg : active === 'volume' ? p.volumeKg : active === 'reps' ? p.maxReps : Math.round(p.durationSeconds / 60);
          if (raw == null || raw === 0) return null;
          const value = active === 'e1rm' || active === 'weight' || active === 'volume' ? round(kgToUnit(raw, unit), 1) : raw;
          return { date: new Date(p.date), value };
        })
        .filter(Boolean) as { date: Date; value: number }[],
    [data.points, active, unit],
  );
  const suffix = active === 'reps' ? 'reps' : active === 'duration' ? 'min' : unit;

  return (
    <Card style={styles.card}>
      <AppText variant="headline">{cardio ? 'Duration' : 'Progression'}</AppText>
      <SegmentedControl options={RANGES} value={range} onChange={onRange} />
      {metrics.length > 1 && <SegmentedControl options={metrics} value={active} onChange={setMetric} />}
      <View style={styles.chart}>
        <LineChart
          data={points}
          height={200}
          color={active === 'volume' ? colors.accent : colors.primary}
          formatValue={(v) => `${active === 'volume' ? Math.round(v).toLocaleString() : v} ${suffix}`}
          formatDate={shortDate}
          emptyMessage="No data in this period"
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 1 },
  dimmed: { opacity: 0.6 },
  summary: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 12, borderRadius: 16 },
  card: { gap: 12 },
  bestRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chart: { marginHorizontal: -4 },
  history: { gap: 8 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  right: { alignItems: 'flex-end', gap: 1 },
});

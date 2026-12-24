import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LineChart } from '../../../components/charts/LineChart';
import { AppText, Card, DateField, EmptyState, ErrorState, ProgressBar, SectionHeader, SegmentedControl, Skeleton } from '../../../components/ui';
import { useUnit } from '../../../hooks/useProfile';
import { useWeightAnalytics } from '../../../hooks/useProgress';
import { useWeightHistory, useWeightStats } from '../../../hooks/useWeights';
import { useTheme } from '../../../theme/ThemeProvider';
import type { WeightRange, WeightStats, WeightUnit } from '../../../types/api';
import { formatWeightDelta, kgToUnit, label, round, shortDate, weightValue } from '../../../utils/format';
import { WeightRow } from '../WeightHistoryScreen';

type ChartRange = Exclude<WeightRange, 'all'>;
const RANGES: { value: ChartRange; label: string }[] = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1Y' },
  { value: 'custom', label: 'Custom' },
];

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

export function WeightPanel() {
  const navigation = useNavigation();
  const unit = useUnit();
  const [range, setRange] = useState<ChartRange>('30d');
  const [custom, setCustom] = useState({ from: daysAgo(30), to: new Date() });
  const stats = useWeightStats(range, range === 'custom' ? custom : null);
  const recent = useWeightHistory(5);

  useFocusEffect(
    useCallback(() => {
      void stats.refetch();
      void recent.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const logWeight = () => navigation.navigate('WeightEntry');
  const entries = recent.data?.pages[0]?.items ?? [];

  if (stats.isLoading) {
    return (
      <>
        <Skeleton height={200} radius={20} />
        <Skeleton height={300} radius={20} />
      </>
    );
  }
  if (stats.error || !stats.data) {
    return (
      <Card>
        <ErrorState compact error={stats.error} onRetry={stats.refetch} />
      </Card>
    );
  }
  if (stats.data.summary.totalEntries === 0) {
    return (
      <Card>
        <EmptyState compact icon="scale-outline" title="Start tracking your weight" message="Log your first weigh-in to see your progress, BMI and trend graphs." actionLabel="Log weight" onAction={logWeight} />
      </Card>
    );
  }

  return (
    <>
      <Animated.View entering={FadeInDown.duration(350)}>
        <SummaryCard stats={stats.data} unit={unit} onSetTarget={() => navigation.navigate('GoalEditor', { type: 'target_weight' })} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(60).duration(350)}>
        <Card style={styles.chartCard}>
          <AppText variant="headline">Weight trend</AppText>
          <SegmentedControl options={RANGES} value={range} onChange={setRange} />
          {range === 'custom' && (
            <View style={styles.customRow}>
              <View style={styles.flex}>
                <DateField label="From" value={custom.from} maximumDate={custom.to} onChange={(from) => setCustom((c) => ({ ...c, from }))} />
              </View>
              <View style={styles.flex}>
                <DateField label="To" value={custom.to} minimumDate={custom.from} maximumDate={new Date()} onChange={(to) => setCustom((c) => ({ ...c, to }))} />
              </View>
            </View>
          )}
          <TrendChart stats={stats.data} unit={unit} range={range} dimmed={stats.isPlaceholderData} />
          <RangeStats stats={stats.data} unit={unit} />
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100).duration(350)}>
        <WeightAverages unit={unit} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(140).duration(350)}>
        <SectionHeader title="Recent entries" actionLabel="See all" onAction={() => navigation.navigate('WeightHistory')} />
        <View>
          {entries.map((r, i) => (
            <WeightRow key={r.id} record={r} unit={unit} first={i === 0} last={i === entries.length - 1} onPress={() => navigation.navigate('WeightEntry', { id: r.id })} />
          ))}
        </View>
      </Animated.View>
    </>
  );
}

/** Weekly / monthly average weight with the latest period-over-period change. */
function WeightAverages({ unit }: { unit: WeightUnit }) {
  const { colors } = useTheme();
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const { data } = useWeightAnalytics();
  const points = useMemo(() => {
    if (!data) return [];
    const list = period === 'weekly' ? data.weekly.map((w) => ({ date: w.weekStart, avg: w.averageKg })) : data.monthly.map((m) => ({ date: `${m.month}-01`, avg: m.averageKg }));
    return list.filter((p) => p.avg != null).map((p) => ({ date: new Date(`${p.date}T12:00:00`), value: round(kgToUnit(p.avg!, unit), 1) }));
  }, [data, period, unit]);
  if (!data) return null;
  const change = period === 'weekly' ? data.weekChange : data.monthChange;
  return (
    <Card style={styles.chartCard}>
      <View style={styles.rowBetween}>
        <AppText variant="headline">Average weight</AppText>
        {change && (
          <AppText variant="footnote" weight="700" color={change.changeKg <= 0 ? 'success' : 'warning'}>
            {formatWeightDelta(change.changeKg, unit)} ({change.changePercent > 0 ? '+' : ''}
            {change.changePercent}%) vs last {period === 'weekly' ? 'week' : 'month'}
          </AppText>
        )}
      </View>
      <SegmentedControl
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'weekly', label: 'Weekly · 12 wks' },
          { value: 'monthly', label: 'Monthly · 12 mo' },
        ]}
      />
      <View style={styles.chart}>
        <LineChart
          data={points}
          height={170}
          color={colors.accent}
          formatValue={(v) => `${v.toFixed(1)} ${unit}`}
          formatDate={(d) => (period === 'weekly' ? `Week of ${shortDate(d)}` : d.toLocaleDateString([], { month: 'long', year: 'numeric' }))}
          emptyMessage="Not enough weigh-ins yet"
        />
      </View>
    </Card>
  );
}

function SummaryCard({ stats, unit, onSetTarget }: { stats: WeightStats; unit: WeightUnit; onSetTarget: () => void }) {
  const s = stats.summary;
  const { colors } = useTheme();
  const lost = (s.totalChangeKg ?? 0) <= 0;
  const reached = s.toGoKg != null && Math.abs(s.toGoKg) < 0.05;

  const tiles = [
    { label: 'Starting', value: weightValue(s.startingKg, unit) },
    { label: 'Target', value: weightValue(s.targetKg, unit) },
    { label: lost ? 'Total lost' : 'Total gained', value: s.totalChangeKg == null ? '—' : formatWeightDelta(s.totalChangeKg, unit).replace(` ${unit}`, '') },
    { label: 'Avg / week', value: s.avgWeeklyChangeKg == null ? '—' : formatWeightDelta(s.avgWeeklyChangeKg, unit).replace(` ${unit}`, '') },
  ];

  return (
    <Card style={styles.summary}>
      <View style={styles.summaryTop}>
        <View style={styles.flex}>
          <AppText variant="overline" color="textTertiary">
            Current weight
          </AppText>
          <View style={styles.valueRow}>
            <AppText variant="metric">{weightValue(s.currentKg, unit)}</AppText>
            <AppText variant="headline" color="textSecondary">
              {unit}
            </AppText>
          </View>
        </View>
        {s.bmi != null && (
          <View style={[styles.bmi, { backgroundColor: s.bmiCategory === 'normal' ? colors.successSoft : colors.warningSoft }]}>
            <AppText variant="caption" color="textSecondary">
              BMI
            </AppText>
            <AppText variant="headline" weight="800" color={s.bmiCategory === 'normal' ? 'success' : 'warning'}>
              {s.bmi}
            </AppText>
            <AppText variant="caption" weight="600" color={s.bmiCategory === 'normal' ? 'success' : 'warning'}>
              {label(s.bmiCategory)}
            </AppText>
          </View>
        )}
      </View>

      <View style={styles.tiles}>
        {tiles.map((t) => (
          <View key={t.label} style={styles.tile}>
            <AppText variant="subhead" weight="700" numberOfLines={1}>
              {t.value}
            </AppText>
            <AppText variant="caption" color="textTertiary" numberOfLines={1}>
              {t.label}
            </AppText>
          </View>
        ))}
      </View>

      {s.targetKg == null ? (
        <Pressable onPress={onSetTarget} accessibilityRole="button" style={styles.targetLink}>
          <Ionicons name="flag-outline" size={16} color={colors.primary} />
          <AppText variant="subhead" weight="600" color="primary">
            Set a target weight to track progress
          </AppText>
        </Pressable>
      ) : (
        <View style={styles.progress}>
          <View style={styles.progressText}>
            <AppText variant="footnote" weight="600">
              Progress to target
            </AppText>
            <AppText variant="footnote" weight="700" color={reached ? 'success' : 'primary'}>
              {reached ? 'Target reached 🎉' : `${s.progressPercent ?? 0}% · ${formatWeightDelta(Math.abs(s.toGoKg ?? 0), unit).replace('+', '')} to ${(s.toGoKg ?? 0) > 0 ? 'lose' : 'gain'}`}
            </AppText>
          </View>
          <ProgressBar progress={s.progressPercent ?? 0} color={reached ? colors.success : colors.primary} />
        </View>
      )}
    </Card>
  );
}

function TrendChart({ stats, unit, range, dimmed }: { stats: WeightStats; unit: WeightUnit; range: ChartRange; dimmed: boolean }) {
  const points = useMemo(() => stats.points.map((p) => ({ date: new Date(p.date), value: round(kgToUnit(p.weightKg, unit), 1) })), [stats.points, unit]);
  const target = stats.summary.targetKg;
  const long = range === '6m' || range === '1y' || range === 'custom';
  return (
    <View style={[styles.chart, dimmed && styles.dimmed]}>
      <LineChart
        data={points}
        height={200}
        target={target != null ? { value: round(kgToUnit(target, unit), 1), label: `Target ${weightValue(target, unit)}` } : null}
        formatValue={(v) => `${v.toFixed(1)} ${unit}`}
        formatDate={long ? (d) => d.toLocaleDateString([], { month: 'short', day: 'numeric', year: '2-digit' }) : shortDate}
        emptyMessage="No weigh-ins in this period"
      />
    </View>
  );
}

function RangeStats({ stats, unit }: { stats: WeightStats; unit: WeightUnit }) {
  const r = stats.rangeStats;
  const items = [
    { label: 'Change', value: r.changeKg == null ? '—' : formatWeightDelta(r.changeKg, unit), sub: r.changePercent != null ? `${r.changePercent > 0 ? '+' : ''}${r.changePercent}%` : null },
    { label: 'Average', value: r.averageKg == null ? '—' : `${weightValue(r.averageKg, unit)}`, sub: `${r.entries} entries` },
    { label: 'Low', value: weightValue(r.minKg, unit), sub: null },
    { label: 'High', value: weightValue(r.maxKg, unit), sub: null },
  ];
  return (
    <View style={styles.tiles}>
      {items.map((t) => (
        <View key={t.label} style={styles.tile}>
          <AppText variant="caption" color="textTertiary">
            {t.label}
          </AppText>
          <AppText variant="subhead" weight="700" numberOfLines={1} adjustsFontSizeToFit>
            {t.value}
          </AppText>
          {t.sub && (
            <AppText variant="caption" color="textSecondary">
              {t.sub}
            </AppText>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summary: { gap: 16 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 2 },
  bmi: { alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, gap: 2 },
  targetLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progress: { gap: 8 },
  progressText: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  chartCard: { gap: 14 },
  customRow: { flexDirection: 'row', gap: 10 },
  chart: { marginHorizontal: -4 },
  dimmed: { opacity: 0.5 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
});

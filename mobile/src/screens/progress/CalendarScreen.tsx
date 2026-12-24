import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { CATEGORY_META } from '../../components/exercise/categoryMeta';
import { AppText, Card, ErrorState, Screen, SectionHeader, Skeleton } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useCalendar } from '../../hooks/useProgress';
import type { RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import type { CalendarMonth } from '../../types/api';
import { formatDuration, formatVolume, longDate, shortDate } from '../../utils/format';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const pad = (n: number) => String(n).padStart(2, '0');
const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const dateKey = (d: Date) => `${monthKey(d)}-${pad(d.getDate())}`;

function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

/** Monday-first grid for a month: null for leading/trailing blanks. */
function monthGrid(key: string): (string | null)[] {
  const [y, m] = key.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(`${key}-${pad(d)}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Monthly training calendar: workout vs rest days, weekly frequency and each day's workouts. */
export function CalendarScreen({ navigation }: RootScreenProps<'Calendar'>) {
  const { colors, radius } = useTheme();
  const unit = useUnit();
  const today = dateKey(new Date());
  const [month, setMonth] = useState(monthKey(new Date()));
  const [selected, setSelected] = useState<string>(today);
  const { data, error, isLoading, refetch, isPlaceholderData } = useCalendar(month);

  const byDate = useMemo(() => new Map((data?.month === month ? data.days : []).map((d) => [d.date, d.workouts])), [data, month]);
  const cells = useMemo(() => monthGrid(month), [month]);
  const isCurrentMonth = month === monthKey(new Date());
  const [y, m] = month.split('-').map(Number);
  const title = new Date(y, m - 1, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });

  const go = (delta: number) => {
    const next = shiftMonth(month, delta);
    void Haptics.selectionAsync();
    setMonth(next);
    setSelected(next === monthKey(new Date()) ? today : `${next}-01`);
  };

  const dayWorkouts = byDate.get(selected) ?? [];
  const selectedIsPast = selected <= today;

  return (
    <Screen underHeader onRefresh={refetch}>
      <Card style={styles.card}>
        <View style={styles.header}>
          <Pressable onPress={() => go(-1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month">
            <Ionicons name="chevron-back" size={24} color={colors.primary} />
          </Pressable>
          <Pressable onPress={() => !isCurrentMonth && (setMonth(monthKey(new Date())), setSelected(today))} accessibilityRole="button" accessibilityLabel={`${title}${isCurrentMonth ? '' : ', jump to this month'}`}>
            <AppText variant="headline" align="center">
              {title}
            </AppText>
          </Pressable>
          <Pressable onPress={() => go(1)} disabled={isCurrentMonth} hitSlop={10} accessibilityRole="button" accessibilityLabel="Next month">
            <Ionicons name="chevron-forward" size={24} color={isCurrentMonth ? colors.textTertiary : colors.primary} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {WEEKDAYS.map((d, i) => (
            <AppText key={i} variant="caption" color="textTertiary" align="center" style={styles.cell}>
              {d}
            </AppText>
          ))}
        </View>

        <View style={[styles.grid, isPlaceholderData && styles.dimmed]}>
          {cells.map((c, i) => {
            if (!c) return <View key={`b${i}`} style={styles.cell} />;
            const has = byDate.has(c);
            const isToday = c === today;
            const isSel = c === selected;
            const future = c > today;
            return (
              <Pressable
                key={c}
                onPress={() => setSelected(c)}
                style={styles.cell}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                accessibilityLabel={`${longDate(`${c}T12:00:00`)}${has ? `, ${byDate.get(c)!.length} workout` : future ? '' : ', rest day'}`}
              >
                <View
                  style={[
                    styles.day,
                    { borderRadius: radius.pill },
                    has && { backgroundColor: colors.primary },
                    isSel && !has && { backgroundColor: colors.surfaceAlt },
                    isToday && { borderWidth: 2, borderColor: has ? colors.text : colors.primary },
                    isSel && has && { borderWidth: 2, borderColor: colors.text },
                  ]}
                >
                  <AppText variant="subhead" weight={has || isToday ? '800' : '500'} color={has ? 'onPrimary' : future ? 'textTertiary' : 'text'}>
                    {Number(c.slice(8))}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.legend}>
          <Legend color={colors.primary} label="Workout" />
          <Legend color={colors.surfaceAlt} label="Rest" />
          <Legend color="transparent" border={colors.primary} label="Today" />
        </View>
      </Card>

      {isLoading ? (
        <Skeleton height={110} radius={20} />
      ) : error || !data ? (
        <Card>
          <ErrorState compact error={error} onRetry={refetch} />
        </Card>
      ) : (
        <Summary data={data} />
      )}

      <View>
        <SectionHeader title={selected === today ? 'Today' : longDate(`${selected}T12:00:00`)} />
        {dayWorkouts.length ? (
          <View style={styles.list}>
            {dayWorkouts.map((w) => (
              <Animated.View key={w.id} entering={FadeIn.duration(200)}>
                <Card onPress={() => navigation.navigate('SessionDetail', { id: w.id })} style={styles.workout} accessibilityLabel={w.name}>
                  <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
                    <MaterialCommunityIcons name={w.categories[0] ? CATEGORY_META[w.categories[0]].icon : 'dumbbell'} size={20} color={colors.primary} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="headline" numberOfLines={1}>
                      {w.name}
                    </AppText>
                    <AppText variant="footnote" color="textSecondary">
                      {new Date(w.startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {formatDuration(w.durationSeconds)} · {w.totalSets} sets · {formatVolume(w.totalVolumeKg, unit)}
                    </AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                </Card>
              </Animated.View>
            ))}
          </View>
        ) : (
          <Card style={styles.rest}>
            <Ionicons name={selectedIsPast ? 'bed-outline' : 'calendar-outline'} size={22} color={colors.textTertiary} />
            <AppText variant="subhead" color="textSecondary" style={styles.flex}>
              {selectedIsPast ? 'Rest day — no workouts logged.' : 'Nothing planned yet.'}
            </AppText>
          </Card>
        )}
      </View>
    </Screen>
  );
}

function Summary({ data }: { data: CalendarMonth }) {
  const { colors } = useTheme();
  const tiles = [
    { label: 'Workouts', value: String(data.summary.workouts) },
    { label: 'Training days', value: String(data.summary.workoutDays) },
    { label: 'Rest days', value: String(data.summary.restDays) },
    { label: 'Time', value: formatDuration(data.summary.durationSeconds) },
  ];
  const goal = data.summary.weeklyGoal;
  return (
    <Card style={styles.card}>
      <View style={styles.tiles}>
        {tiles.map((t) => (
          <View key={t.label} style={styles.tile}>
            <AppText variant="headline" weight="800">
              {t.value}
            </AppText>
            <AppText variant="caption" color="textTertiary" numberOfLines={1}>
              {t.label}
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.weeks}>
        <AppText variant="footnote" weight="600">
          Weekly frequency · goal {goal}
        </AppText>
        {data.weeks.map((w) => (
          <View key={w.weekStart} style={styles.weekLine}>
            <AppText variant="caption" color="textSecondary" style={styles.weekLabel}>
              {shortDate(`${w.weekStart}T12:00:00`)}
            </AppText>
            <View style={styles.dots}>
              {Array.from({ length: Math.max(goal, w.workouts) }, (_, i) => (
                <View key={i} style={[styles.dot, { backgroundColor: i < w.workouts ? (w.workouts >= goal ? colors.success : colors.primary) : colors.surfaceAlt }]} />
              ))}
            </View>
            <AppText variant="caption" weight="700" color={w.workouts >= goal ? 'success' : 'textSecondary'}>
              {w.workouts}/{goal}
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

function Legend({ color, label, border }: { color: string; label: string; border?: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color, borderColor: border ?? 'transparent', borderWidth: border ? 2 : 0 }]} />
      <AppText variant="caption" color="textSecondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  weekRow: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dimmed: { opacity: 0.5 },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  day: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, gap: 1 },
  weeks: { gap: 8 },
  weekLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weekLabel: { width: 48 },
  dots: { flex: 1, flexDirection: 'row', gap: 4 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  list: { gap: 8 },
  workout: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rest: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});

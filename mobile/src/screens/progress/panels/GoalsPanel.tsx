import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AppText, Badge, Button, Card, EmptyState, ErrorState, ProgressRing, SectionHeader, Skeleton } from '../../../components/ui';
import { useUnit } from '../../../hooks/useProfile';
import { useGoals } from '../../../hooks/useProgress';
import { useTheme } from '../../../theme/ThemeProvider';
import type { Goal, WeightUnit } from '../../../types/api';
import { longDate } from '../../../utils/format';
import { GOAL_META, deadlineText, goalValue } from '../../../utils/goals';

export function GoalsPanel() {
  const navigation = useNavigation();
  const unit = useUnit();
  const { data, error, isLoading, refetch } = useGoals('all');

  if (isLoading) {
    return (
      <>
        <Skeleton height={140} radius={20} />
        <Skeleton height={140} radius={20} />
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

  const active = data.filter((g) => g.status === 'active');
  const past = data.filter((g) => g.status !== 'active');
  const newGoal = () => navigation.navigate('GoalEditor');
  const open = (g: Goal) => navigation.navigate('GoalEditor', { id: g.id });

  return (
    <View style={styles.gap}>
      {active.length === 0 ? (
        <Card>
          <EmptyState
            compact
            icon="flag-outline"
            title="Set your first goal"
            message="Body weight, weekly workouts, daily activity, or a strength or rep target for any exercise."
            actionLabel="New goal"
            onAction={newGoal}
          />
        </Card>
      ) : (
        <>
          {active.map((g, i) => (
            <Animated.View key={g.id} entering={FadeInDown.delay(i * 50).duration(300)}>
              <GoalCard goal={g} unit={unit} onPress={() => open(g)} />
            </Animated.View>
          ))}
          <Button title="New goal" icon="add" variant="secondary" onPress={newGoal} />
        </>
      )}

      {past.length > 0 && (
        <View>
          <SectionHeader title="Goal history" />
          <View style={styles.past}>
            {past.map((g) => (
              <PastGoalRow key={g.id} goal={g} unit={unit} onPress={() => open(g)} />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

function GoalCard({ goal, unit, onPress }: { goal: Goal; unit: WeightUnit; onPress: () => void }) {
  const { colors } = useTheme();
  const meta = GOAL_META[goal.type];
  const pct = goal.progressPercent ?? 0;
  const done = goal.achieved;
  const deadline = deadlineText(goal);
  const ringColor = done ? colors.success : colors.primary;
  const streak = goal.history ? goal.history.filter((h) => h.achieved).length : 0;

  return (
    <Card onPress={onPress} style={styles.card} accessibilityLabel={`${goal.title}, ${pct}%`}>
      <View style={styles.top}>
        <ProgressRing progress={pct} size={68} strokeWidth={7} color={ringColor}>
          <AppText variant="subhead" weight="800">
            {pct}%
          </AppText>
        </ProgressRing>
        <View style={styles.flex}>
          <View style={styles.titleRow}>
            <Ionicons name={meta.icon} size={15} color={colors.textSecondary} />
            <AppText variant="caption" color="textSecondary">
              {meta.label}
              {goal.recurring ? (goal.type === 'weekly_workouts' ? ' · this week' : ' · today') : ''}
            </AppText>
          </View>
          <AppText variant="headline" numberOfLines={2}>
            {goal.title}
          </AppText>
          <AppText variant="footnote" color="textSecondary">
            <AppText variant="footnote" weight="700">
              {goalValue(goal.type, goal.currentValue, unit, goal.unit)}
            </AppText>{' '}
            of {goalValue(goal.type, goal.targetValue, unit, goal.unit)}
          </AppText>
        </View>
      </View>

      {(deadline || done) && (
        <View style={styles.badges}>
          {done && <Badge label={goal.recurring ? 'Done for now 🎉' : 'Achieved 🎉'} tone="success" />}
          {deadline && <Badge label={deadline} tone={deadline.includes('overdue') ? 'danger' : 'neutral'} />}
        </View>
      )}

      {goal.history && (
        <View style={styles.historyBlock}>
          <View style={styles.dots}>
            {goal.history.map((h) => (
              <View key={h.start} style={styles.dotCol}>
                <View style={[styles.dot, { backgroundColor: h.achieved ? colors.success : h.value > 0 ? colors.primarySoft : colors.surfaceAlt }]}>
                  {h.achieved && <Ionicons name="checkmark" size={12} color={colors.onPrimary} />}
                </View>
                <AppText variant="caption" color="textTertiary" style={styles.dotLabel}>
                  {Number(h.label.split('-')[1])}
                </AppText>
              </View>
            ))}
          </View>
          <AppText variant="caption" color="textSecondary">
            Achieved {streak} of the last {goal.history.length} {goal.type === 'weekly_workouts' ? 'weeks' : 'days'}
          </AppText>
        </View>
      )}
    </Card>
  );
}

function PastGoalRow({ goal, unit, onPress }: { goal: Goal; unit: WeightUnit; onPress: () => void }) {
  const { colors } = useTheme();
  const completed = goal.status === 'completed';
  return (
    <Card onPress={onPress} style={styles.pastRow} accessibilityLabel={`${goal.title}, ${goal.status}`}>
      <Ionicons name={completed ? 'checkmark-circle' : 'close-circle-outline'} size={24} color={completed ? colors.success : colors.textTertiary} />
      <View style={styles.flex}>
        <AppText variant="subhead" weight="600" numberOfLines={1}>
          {goal.title}
        </AppText>
        <AppText variant="caption" color="textTertiary">
          {completed ? `Achieved ${goal.completedAt ? longDate(goal.completedAt) : ''}` : 'Set aside'} · target {goalValue(goal.type, goal.targetValue, unit, goal.unit)}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  gap: { gap: 14 },
  card: { gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badges: { flexDirection: 'row', gap: 6 },
  historyBlock: { gap: 6 },
  dots: { flexDirection: 'row', justifyContent: 'space-between' },
  dotCol: { alignItems: 'center', gap: 3 },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  dotLabel: { fontSize: 10 },
  past: { gap: 8 },
  pastRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
});

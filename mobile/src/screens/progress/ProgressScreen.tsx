import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActionSheetIOS, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ListGroup, ListRow, Screen, SegmentedControl } from '../../components/ui';
import { useQueryClient } from '@tanstack/react-query';
import type { TabScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import { AnalyticsPanel } from './panels/AnalyticsPanel';
import { GoalsPanel } from './panels/GoalsPanel';
import { RecordsPanel } from './panels/RecordsPanel';
import { WeightPanel } from './panels/WeightPanel';
import { qk } from '../../hooks/queryKeys';

type Panel = 'weight' | 'analytics' | 'records' | 'goals';

const PANELS: { value: Panel; label: string }[] = [
  { value: 'weight', label: 'Weight' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'records', label: 'Records' },
  { value: 'goals', label: 'Goals' },
];

const SUBTITLE: Record<Panel, string> = {
  weight: 'Body weight, BMI and trends',
  analytics: 'Frequency, volume and consistency',
  records: 'Personal bests and milestones',
  goals: 'Targets and how close you are',
};

/** Progress tab: weight tracking, workout analytics, personal records and goals. */
export function ProgressScreen({ navigation }: TabScreenProps<'ProgressTab'>) {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const [panel, setPanel] = useState<Panel>('weight');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    const keys = { weight: [qk.weightsAll, qk.weightAnalytics], analytics: [qk.analyticsAll], records: [qk.recordsAll], goals: [qk.goalsAll] }[panel];
    await Promise.all(keys.map((queryKey) => qc.refetchQueries({ queryKey, type: 'active' })));
    setRefreshing(false);
  };

  const add = () =>
    ActionSheetIOS.showActionSheetWithOptions({ options: ['Log weight', 'New goal', 'Cancel'], cancelButtonIndex: 2 }, (i) => {
      if (i === 0) navigation.navigate('WeightEntry');
      if (i === 1) navigation.navigate('GoalEditor');
    });

  return (
    <Screen
      title="Progress"
      subtitle={SUBTITLE[panel]}
      refreshing={refreshing}
      onRefresh={() => void onRefresh()}
      headerRight={
        <Pressable onPress={add} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add">
          <Ionicons name="add-circle" size={34} color={colors.primary} />
        </Pressable>
      }
    >
      <SegmentedControl options={PANELS} value={panel} onChange={setPanel} />

      <Animated.View key={panel} entering={FadeIn.duration(220)} style={styles.panel}>
        {panel === 'weight' && <WeightPanel />}
        {panel === 'analytics' && <AnalyticsPanel />}
        {panel === 'records' && <RecordsPanel />}
        {panel === 'goals' && <GoalsPanel />}
      </Animated.View>

      <ListGroup title="History">
        <ListRow icon="calendar-outline" title="Workout calendar" subtitle="Training and rest days by month" onPress={() => navigation.navigate('Calendar')} />
        <ListRow icon="time-outline" title="Workout history" subtitle="Every completed and logged workout" onPress={() => navigation.navigate('WorkoutHistory')} />
        <ListRow icon="scale-outline" title="Weight history" subtitle="Edit or delete weigh-ins" onPress={() => navigation.navigate('WeightHistory')} />
        <ListRow icon="trophy-outline" title="Achievements" subtitle="Every personal record you've set" onPress={() => navigation.navigate('RecordHistory')} />
      </ListGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 20 },
});

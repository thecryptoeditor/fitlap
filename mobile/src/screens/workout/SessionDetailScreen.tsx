import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useLayoutEffect } from 'react';
import { ActionSheetIOS, Alert, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { CATEGORY_META } from '../../components/exercise/categoryMeta';
import { describeSet } from '../../components/workout/setFields';
import { AppText, Badge, Card, ErrorState, LoadingState, Screen, SectionHeader, StatCard, useToast } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useDeleteSession, useRepeatSession, useSaveSessionAsTemplate, useSession } from '../../hooks/useWorkouts';
import type { RootScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import type { PersonalRecord, WeightUnit } from '../../types/api';
import { alertIfSessionActive } from './activeSessionAlert';
import { formatDuration, formatVolume, formatWeight, longDate } from '../../utils/format';

const RECORD_LABEL: Record<PersonalRecord['type'], string> = {
  max_weight: 'Heaviest weight',
  max_reps: 'Most reps',
  max_volume: 'Best volume',
  estimated_1rm: 'Est. 1-rep max',
};

export function recordValue(r: PersonalRecord, unit: WeightUnit): string {
  if (r.type === 'max_reps') return `${r.value} reps`;
  if (r.type === 'max_volume') return formatVolume(r.value, unit);
  return formatWeight(r.value, unit);
}

export function SessionDetailScreen({ navigation, route }: RootScreenProps<'SessionDetail'>) {
  const { colors } = useTheme();
  const toast = useToast();
  const unit = useUnit();
  const { data: s, error, isLoading, refetch } = useSession(route.params.id);
  const repeat = useRepeatSession();
  const saveTemplate = useSaveSessionAsTemplate();
  const remove = useDeleteSession();

  useLayoutEffect(() => {
    if (!s) return;
    const openMenu = () =>
      ActionSheetIOS.showActionSheetWithOptions(
        { title: s.name, options: ['Edit workout', 'Repeat workout', 'Save as template', 'Delete workout', 'Cancel'], destructiveButtonIndex: 3, cancelButtonIndex: 4 },
        (i) => {
          if (i === 0) navigation.navigate('Session', { id: s.id });
          if (i === 1)
            repeat.mutate(s.id, {
              onSuccess: (live) => navigation.navigate('Session', { id: live.id }),
              onError: (e) => {
                if (!alertIfSessionActive(e, (id) => navigation.navigate('Session', { id }))) toast(errorMessage(e), 'error');
              },
            });
          if (i === 2)
            saveTemplate.mutate({ id: s.id }, { onSuccess: () => toast('Saved to your templates'), onError: (e) => toast(errorMessage(e), 'error') });
          if (i === 3)
            Alert.alert('Delete workout?', 'This removes it from your history, along with any personal records it set.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                  remove.mutate(s.id, {
                    onSuccess: () => {
                      toast('Workout deleted', 'info');
                      navigation.goBack();
                    },
                    onError: (e) => toast(errorMessage(e), 'error'),
                  }),
              },
            ]);
        },
      );
    navigation.setOptions({
      title: s.status === 'in_progress' ? 'In progress' : longDate(s.startedAt),
      headerRight: () => (
        <Pressable onPress={openMenu} hitSlop={10} accessibilityRole="button" accessibilityLabel="Workout options">
          <Ionicons name="ellipsis-horizontal-circle" size={26} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation, s, colors, repeat, saveTemplate, remove, toast]);

  if (isLoading) return <LoadingState />;
  if (error || !s) {
    return (
      <Screen underHeader>
        <ErrorState error={error} onRetry={refetch} />
      </Screen>
    );
  }

  const time = new Date(s.startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return (
    <Screen underHeader onRefresh={refetch}>
      <Animated.View entering={FadeInDown.duration(350)} style={styles.titleBlock}>
        <AppText variant="title1">{s.name}</AppText>
        <AppText variant="subhead" color="textSecondary">
          {longDate(s.startedAt)} · {time}
        </AppText>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(60).duration(350)} style={styles.grid}>
        <View style={styles.gridRow}>
          <StatCard icon="timer-outline" label="Duration" value={formatDuration(s.durationSeconds)} />
          <StatCard icon="weight" label="Volume" value={formatVolume(s.totalVolumeKg, unit).split(' ')[0]} unit={unit} tint="#5B5BF6" />
        </View>
        <View style={styles.gridRow}>
          <StatCard icon="layers-outline" label="Sets" value={String(s.totalSets)} tint="#12A150" />
          <StatCard icon="repeat" label="Reps" value={String(s.totalReps)} tint="#E08A00" />
        </View>
      </Animated.View>

      {s.records.length > 0 && (
        <Animated.View entering={FadeInDown.delay(120).duration(350)}>
          <SectionHeader title="New personal records 🏆" />
          <Card style={styles.records}>
            {s.records.map((r) => (
              <View key={r.id} style={styles.recordRow}>
                <View style={[styles.trophy, { backgroundColor: colors.warningSoft }]}>
                  <MaterialCommunityIcons name="trophy" size={18} color={colors.warning} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="subhead" weight="700" numberOfLines={1}>
                    {r.exerciseName}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">
                    {RECORD_LABEL[r.type]}
                    {r.previousValue != null ? ` · was ${recordValue({ ...r, value: r.previousValue }, unit)}` : ''}
                  </AppText>
                </View>
                <AppText variant="subhead" weight="800" color="warning">
                  {recordValue(r, unit)}
                </AppText>
              </View>
            ))}
          </Card>
        </Animated.View>
      )}

      <Animated.View entering={FadeInDown.delay(180).duration(350)} style={styles.exercises}>
        <SectionHeader title={`Exercises (${s.exercises.length})`} />
        {s.exercises.map((e) => (
          <Card key={e.id} style={styles.exercise} onPress={() => navigation.navigate('ExerciseDetail', { id: e.exerciseId, name: e.exerciseName })}>
            <View style={styles.exHeader}>
              <View style={[styles.exIcon, { backgroundColor: colors.primarySoft }]}>
                <MaterialCommunityIcons name={CATEGORY_META[e.category].icon} size={18} color={colors.primary} />
              </View>
              <AppText variant="headline" numberOfLines={1} style={styles.flex}>
                {e.exerciseName}
              </AppText>
              <Badge label={`${e.sets.filter((x) => x.completed).length} sets`} />
            </View>
            {e.sets.map((set, i) => (
              <View key={i} style={[styles.setRow, { opacity: set.completed ? 1 : 0.45 }]}>
                <AppText variant="footnote" weight="700" color="textTertiary" style={styles.setNo}>
                  {i + 1}
                </AppText>
                <AppText variant="subhead" style={styles.flex}>
                  {describeSet(set, e.exerciseType, unit)}
                </AppText>
                {!set.completed && (
                  <AppText variant="caption" color="textTertiary">
                    skipped
                  </AppText>
                )}
              </View>
            ))}
            {!!e.notes && (
              <AppText variant="footnote" color="textSecondary">
                {e.notes}
              </AppText>
            )}
          </Card>
        ))}
      </Animated.View>

      {!!s.notes && (
        <View>
          <SectionHeader title="Notes" />
          <Card>
            <AppText variant="callout">{s.notes}</AppText>
          </Card>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleBlock: { gap: 4 },
  grid: { gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  records: { gap: 14 },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  trophy: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  exercises: { gap: 10 },
  exercise: { gap: 8 },
  exHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  exIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  setNo: { width: 22, textAlign: 'center' },
});

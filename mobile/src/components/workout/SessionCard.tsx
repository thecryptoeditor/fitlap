import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { SessionSummary, WeightUnit } from '../../types/api';
import { formatDuration, formatVolume, longDate, relativeDay } from '../../utils/format';
import { CATEGORY_META } from '../exercise/categoryMeta';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';

/** Workout history entry: date, name, exercises and totals. */
export const SessionCard = memo(function SessionCard({ session, unit, onPress }: { session: SessionSummary; unit: WeightUnit; onPress: () => void }) {
  const { colors } = useTheme();
  const cat = session.categories[0];
  const day = relativeDay(session.startedAt);
  const stats = [
    { label: 'Duration', value: formatDuration(session.durationSeconds) },
    { label: 'Sets', value: String(session.totalSets) },
    { label: 'Reps', value: String(session.totalReps) },
    { label: 'Volume', value: formatVolume(session.totalVolumeKg, unit) },
  ];
  return (
    <Card onPress={onPress} accessibilityLabel={`${session.name}, ${longDate(session.startedAt)}`} style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
          <MaterialCommunityIcons name={cat ? CATEGORY_META[cat].icon : 'dumbbell'} size={20} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="headline" numberOfLines={1}>
            {session.name}
          </AppText>
          <AppText variant="footnote" color="textSecondary">
            {day === longDate(session.startedAt) ? day : `${day} · ${longDate(session.startedAt)}`}
          </AppText>
        </View>
      </View>
      {session.exerciseNames.length > 0 && (
        <AppText variant="footnote" color="textSecondary" numberOfLines={2}>
          {session.exerciseNames.join(' · ')}
        </AppText>
      )}
      <View style={[styles.stats, { borderTopColor: colors.border }]}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <AppText variant="subhead" weight="700" numberOfLines={1}>
              {s.value}
            </AppText>
            <AppText variant="caption" color="textTertiary">
              {s.label}
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { gap: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  stats: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10 },
  stat: { flex: 1, gap: 1 },
});

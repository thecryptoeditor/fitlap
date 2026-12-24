import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { ActionSheetIOS, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { ExerciseCategory, ExerciseType, PerformedSet, WeightUnit } from '../../types/api';
import { kgToUnit, round, unitToKg } from '../../utils/format';
import { CATEGORY_META } from '../exercise/categoryMeta';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { NumberCell } from './NumberCell';
import { describeSet } from './setFields';

/**
 * - live: sets are ticked off as they are done (starts the rest timer)
 * - log:  recording a finished workout; ticks still decide which sets count
 * - plan: target sets for a workout plan/template, no ticks or history
 */
export type SetsMode = 'live' | 'log' | 'plan';

export interface ExerciseSetsCardProps {
  name: string;
  category: ExerciseCategory;
  type: ExerciseType;
  sets: PerformedSet[];
  notes: string;
  unit: WeightUnit;
  mode: SetsMode;
  previous?: PerformedSet[];
  onChangeSet: (index: number, set: PerformedSet) => void;
  onToggleSet?: (index: number) => void;
  onAddSet: () => void;
  onRemoveSet: (index: number) => void;
  onChangeNotes: (notes: string) => void;
  onMenu: () => void;
}

export function ExerciseSetsCard({
  name,
  category,
  type,
  sets,
  notes,
  unit,
  mode,
  previous,
  onChangeSet,
  onToggleSet,
  onAddSet,
  onRemoveSet,
  onChangeNotes,
  onMenu,
}: ExerciseSetsCardProps) {
  const { colors, radius } = useTheme();
  const cardio = type === 'cardio';
  const showCheck = mode !== 'plan';
  const showPrevious = mode !== 'plan';
  const doneCount = sets.filter((s) => s.completed).length;

  const confirmRemoveSet = (i: number) => {
    ActionSheetIOS.showActionSheetWithOptions(
      { title: `Set ${i + 1}`, options: ['Remove set', 'Cancel'], destructiveButtonIndex: 0, cancelButtonIndex: 1 },
      (idx) => idx === 0 && onRemoveSet(i),
    );
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
          <MaterialCommunityIcons name={CATEGORY_META[category].icon} size={18} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="headline" numberOfLines={1}>
            {name}
          </AppText>
          {showCheck && (
            <AppText variant="caption" color="textTertiary">
              {doneCount}/{sets.length} sets done
            </AppText>
          )}
        </View>
        <Pressable onPress={onMenu} hitSlop={10} accessibilityLabel={`Options for ${name}`} accessibilityRole="button">
          <Ionicons name="ellipsis-horizontal-circle" size={26} color={colors.textTertiary} />
        </Pressable>
      </View>

      <View style={styles.row}>
        <AppText variant="overline" color="textTertiary" style={styles.setCol}>
          Set
        </AppText>
        {showPrevious && (
          <AppText variant="overline" color="textTertiary" style={styles.prevCol}>
            Previous
          </AppText>
        )}
        <AppText variant="overline" color="textTertiary" style={styles.valueCol} align="center">
          {cardio ? 'min' : type === 'bodyweight' ? `+${unit}` : unit}
        </AppText>
        <AppText variant="overline" color="textTertiary" style={styles.valueCol} align="center">
          {cardio ? 'km' : 'reps'}
        </AppText>
        {showCheck && <View style={styles.checkCol} />}
      </View>

      {sets.map((s, i) => {
        const prev = previous?.[i];
        return (
          <View key={i} style={styles.row}>
            <Pressable onPress={() => confirmRemoveSet(i)} style={styles.setCol} accessibilityLabel={`Set ${i + 1} options`} hitSlop={6}>
              <View style={[styles.setBadge, { backgroundColor: s.completed && showCheck ? colors.success : colors.surfaceAlt, borderRadius: radius.sm }]}>
                <AppText variant="footnote" weight="700" color={s.completed && showCheck ? 'onPrimary' : 'textSecondary'}>
                  {i + 1}
                </AppText>
              </View>
            </Pressable>
            {showPrevious && (
              <AppText variant="caption" color="textTertiary" numberOfLines={1} style={styles.prevCol}>
                {prev ? describeSet(prev, type, unit) : '—'}
              </AppText>
            )}
            {cardio ? (
              <>
                <View style={styles.valueCol}>
                  <NumberCell
                    value={s.durationSeconds != null ? round(s.durationSeconds / 60, 2) : null}
                    onChange={(v) => onChangeSet(i, { ...s, durationSeconds: v == null ? null : Math.round(v * 60) })}
                    accessibilityLabel={`Set ${i + 1} minutes`}
                    done={s.completed && showCheck}
                    max={1440}
                  />
                </View>
                <View style={styles.valueCol}>
                  <NumberCell
                    value={s.distanceKm}
                    onChange={(v) => onChangeSet(i, { ...s, distanceKm: v })}
                    accessibilityLabel={`Set ${i + 1} distance in kilometres`}
                    done={s.completed && showCheck}
                    max={1000}
                  />
                </View>
              </>
            ) : (
              <>
                <View style={styles.valueCol}>
                  <NumberCell
                    value={s.weightKg != null ? round(kgToUnit(s.weightKg, unit), 2) : null}
                    onChange={(v) => onChangeSet(i, { ...s, weightKg: v == null ? null : unitToKg(v, unit) })}
                    placeholder={type === 'bodyweight' ? 'BW' : '—'}
                    accessibilityLabel={`Set ${i + 1} weight in ${unit}`}
                    done={s.completed && showCheck}
                    max={unit === 'lbs' ? 2200 : 1000}
                  />
                </View>
                <View style={styles.valueCol}>
                  <NumberCell
                    value={s.reps}
                    decimals={false}
                    onChange={(v) => onChangeSet(i, { ...s, reps: v })}
                    accessibilityLabel={`Set ${i + 1} reps`}
                    done={s.completed && showCheck}
                    max={1000}
                  />
                </View>
              </>
            )}
            {showCheck && (
              <Pressable
                onPress={() => {
                  void Haptics.impactAsync(s.completed ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
                  onToggleSet?.(i);
                }}
                hitSlop={6}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: s.completed }}
                accessibilityLabel={`Mark set ${i + 1} ${s.completed ? 'not done' : 'done'}`}
                style={[styles.checkCol, styles.check, { borderRadius: radius.sm, backgroundColor: s.completed ? colors.success : colors.surfaceAlt }]}
              >
                <Ionicons name="checkmark" size={20} color={s.completed ? colors.onPrimary : colors.textTertiary} />
              </Pressable>
            )}
          </View>
        );
      })}

      <Pressable onPress={onAddSet} style={[styles.addSet, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]} accessibilityRole="button" accessibilityLabel={`Add set to ${name}`}>
        <Ionicons name="add" size={18} color={colors.primary} />
        <AppText variant="footnote" weight="700" color="primary">
          Add set
        </AppText>
      </Pressable>

      <TextInput
        value={notes}
        onChangeText={onChangeNotes}
        placeholder="Notes"
        placeholderTextColor={colors.textTertiary}
        maxLength={500}
        multiline
        accessibilityLabel={`Notes for ${name}`}
        style={[styles.notes, { color: colors.text }]}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  setCol: { width: 34 },
  setBadge: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  prevCol: { flex: 1.3 },
  valueCol: { flex: 1, flexDirection: 'row' },
  checkCol: { width: 38 },
  check: { height: 38, alignItems: 'center', justifyContent: 'center' },
  addSet: { height: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 2 },
  notes: { fontSize: 14, paddingVertical: 4, minHeight: 28 },
});

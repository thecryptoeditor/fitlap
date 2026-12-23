import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ProfileDraft, useProfileDraft } from '../../hooks/useProfileDraft';
import { DIFFICULTIES, FITNESS_GOALS, GENDERS, WORKOUT_TYPES } from '../../types/api';
import { cmToFeetInches, label, parseDecimal } from '../../utils/format';
import { AppText, Chip, DateField, OptionGroup, SegmentedControl, TextField } from '../ui';

type DraftApi = ReturnType<typeof useProfileDraft>;

const opts = <T extends string>(values: readonly T[]) => values.map((v) => ({ value: v, label: label(v) }));
const maxDob = new Date(new Date().getFullYear() - 10, 11, 31);

/** Reusable profile form sections shared by Onboarding and Edit Profile. */
export function PersonalFields({ api, showName }: { api: DraftApi; showName?: boolean }) {
  const { draft, set, errors } = api;
  const h = parseDecimal(draft.heightCm);
  const ftIn = h && h >= 50 ? cmToFeetInches(h) : null;
  return (
    <View style={styles.section}>
      {showName && <TextField label="Name" icon="person-outline" value={draft.name} onChangeText={(t) => set('name', t)} error={errors.name} />}
      <DateField label="Date of birth" value={draft.dateOfBirth} onChange={(d) => set('dateOfBirth', d)} maximumDate={maxDob} minimumDate={new Date(1910, 0, 1)} />
      <OptionGroup label="Gender" options={opts(GENDERS)} value={draft.gender} onChange={(v: ProfileDraft['gender']) => set('gender', v)} />
      <TextField
        label="Height"
        value={draft.heightCm}
        onChangeText={(t) => set('heightCm', t)}
        keyboardType="decimal-pad"
        suffix="cm"
        placeholder="175"
        error={errors.heightCm}
        hint={ftIn ? `≈ ${ftIn.ft}′ ${ftIn.inch}″` : undefined}
      />
    </View>
  );
}

export function BodyFields({ api, showCurrent = true }: { api: DraftApi; showCurrent?: boolean }) {
  const { draft, set, setUnit, errors } = api;
  return (
    <View style={styles.section}>
      <View style={styles.unitRow}>
        <AppText variant="footnote" weight="600" color="textSecondary" style={styles.unitLabel}>
          Weight unit
        </AppText>
        <View style={styles.flex}>
          <SegmentedControl options={[{ value: 'kg', label: 'Kilograms' }, { value: 'lbs', label: 'Pounds' }]} value={draft.unit} onChange={setUnit} />
        </View>
      </View>
      {showCurrent && (
        <TextField
          label="Current weight"
          value={draft.currentWeight}
          onChangeText={(t) => set('currentWeight', t)}
          keyboardType="decimal-pad"
          suffix={draft.unit}
          placeholder={draft.unit === 'kg' ? '75.0' : '165.0'}
          error={errors.currentWeight}
          hint="Saved to your weight history"
        />
      )}
      <TextField
        label="Target weight"
        value={draft.targetWeight}
        onChangeText={(t) => set('targetWeight', t)}
        keyboardType="decimal-pad"
        suffix={draft.unit}
        placeholder={draft.unit === 'kg' ? '70.0' : '155.0'}
        error={errors.targetWeight}
      />
    </View>
  );
}

export function FitnessFields({ api }: { api: DraftApi }) {
  const { draft, set } = api;
  return (
    <View style={styles.section}>
      <OptionGroup label="Fitness level" options={opts(DIFFICULTIES)} value={draft.fitnessLevel} onChange={(v: ProfileDraft['fitnessLevel']) => set('fitnessLevel', v)} />
      <OptionGroup label="Your goals" multiple options={opts(FITNESS_GOALS)} value={draft.fitnessGoals} onChange={(v: ProfileDraft['fitnessGoals']) => set('fitnessGoals', v)} />
      <OptionGroup
        label="Preferred workout type"
        options={opts(WORKOUT_TYPES)}
        value={draft.preferredWorkoutType}
        onChange={(v: ProfileDraft['preferredWorkoutType']) => set('preferredWorkoutType', v)}
      />
      <View style={styles.weekly}>
        <AppText variant="footnote" weight="600" color="textSecondary" style={styles.unitLabel}>
          Weekly workout goal
        </AppText>
        <View style={styles.wrap}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <Chip key={n} label={`${n}×`} selected={draft.weeklyWorkoutGoal === n} onPress={() => set('weeklyWorkoutGoal', n)} />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 18 },
  unitRow: { gap: 8 },
  unitLabel: { marginLeft: 4 },
  flex: { flex: 1 },
  weekly: { gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

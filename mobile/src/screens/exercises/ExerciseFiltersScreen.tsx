import React, { useLayoutEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch } from 'react-native';
import { CATEGORY_META } from '../../components/exercise/categoryMeta';
import { AppText, Button, Card, OptionGroup, Screen } from '../../components/ui';
import { useExerciseFilters } from '../../context/ExerciseFiltersContext';
import type { RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import { DIFFICULTIES, EQUIPMENT, EXERCISE_CATEGORIES, EXERCISE_TYPES, type ExerciseFilters, type ExerciseSort } from '../../types/api';
import { label } from '../../utils/format';

const SORTS: { value: ExerciseSort; label: string }[] = [
  { value: 'name', label: 'Name A–Z' },
  { value: '-name', label: 'Name Z–A' },
  { value: 'difficulty', label: 'Easiest first' },
  { value: '-difficulty', label: 'Hardest first' },
  { value: 'newest', label: 'Newest' },
];

/** Modal sheet for sorting & filtering the library. Changes apply when the user taps "Show results". */
export function ExerciseFiltersScreen({ navigation }: RootScreenProps<'ExerciseFilters'>) {
  const { colors } = useTheme();
  const { filters, setFilters } = useExerciseFilters();
  const [draft, setDraft] = useState<Omit<ExerciseFilters, 'search'>>(filters);
  const update = (patch: Partial<ExerciseFilters>) => setDraft((d) => ({ ...d, ...patch }));
  const orUndefined = <T,>(arr: T[]) => (arr.length ? arr : undefined);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={() => setDraft({ sort: 'name' })} hitSlop={10}>
          <AppText variant="body" color="primary">
            Reset
          </AppText>
        </Pressable>
      ),
    });
  }, [navigation]);

  return (
    <Screen
      underHeader
      footer={
        <Button
          title="Show results"
          onPress={() => {
            setFilters(draft);
            navigation.goBack();
          }}
        />
      }
    >
      <OptionGroup label="Sort by" options={SORTS} value={draft.sort ?? 'name'} onChange={(v: ExerciseSort) => update({ sort: v })} />
      <Card style={styles.row}>
        <AppText variant="callout" style={styles.flex}>
          Favourites only
        </AppText>
        <Switch value={!!draft.favourites} onValueChange={(v) => update({ favourites: v || undefined })} trackColor={{ true: colors.primary }} />
      </Card>
      <OptionGroup
        label="Muscle group"
        multiple
        options={EXERCISE_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_META[c].label }))}
        value={draft.category ?? []}
        onChange={(v: ExerciseFilters['category'] & {}) => update({ category: orUndefined(v) })}
      />
      <OptionGroup
        label="Difficulty"
        multiple
        options={DIFFICULTIES.map((d) => ({ value: d, label: label(d) }))}
        value={draft.difficulty ?? []}
        onChange={(v: ExerciseFilters['difficulty'] & {}) => update({ difficulty: orUndefined(v) })}
      />
      <OptionGroup
        label="Exercise type"
        multiple
        options={EXERCISE_TYPES.map((t) => ({ value: t, label: label(t) }))}
        value={draft.type ?? []}
        onChange={(v: ExerciseFilters['type'] & {}) => update({ type: orUndefined(v) })}
      />
      <OptionGroup
        label="Equipment"
        multiple
        options={EQUIPMENT.map((e) => ({ value: e, label: label(e) }))}
        value={draft.equipment ?? []}
        onChange={(v: ExerciseFilters['equipment'] & {}) => update({ equipment: orUndefined(v) })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  flex: { flex: 1 },
});

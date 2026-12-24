import { Ionicons } from '@expo/vector-icons';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseIllustration } from '../../components/exercise/ExerciseIllustration';
import { CATEGORY_META } from '../../components/exercise/categoryMeta';
import { AppText, Button, Chip, EmptyState, ErrorState, TextField } from '../../components/ui';
import { useDebounce } from '../../hooks/useDebounce';
import { useExerciseList } from '../../hooks/useExercises';
import type { PickedExercise, RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import { EXERCISE_CATEGORIES, type ExerciseCategory, type ExerciseFilters, type ExerciseSummary } from '../../types/api';

const toPicked = (e: ExerciseSummary): PickedExercise => ({
  id: e.id,
  name: e.name,
  category: e.category,
  type: e.type,
  recommendedSets: e.recommendedSets,
  recommendedReps: e.recommendedReps,
  restSeconds: e.restSeconds,
});

/** Multi-select exercise search; hands the selection back to the screen that opened it. */
export function ExercisePickerScreen({ navigation, route }: RootScreenProps<'ExercisePicker'>) {
  const { colors, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ExerciseCategory | null>(null);
  const [favourites, setFavourites] = useState(false);
  // Map keeps selection order, which becomes the order exercises are added in.
  const [selected, setSelected] = useState<Map<string, PickedExercise>>(new Map());

  const debounced = useDebounce(search.trim(), 300);
  const filters = useMemo<ExerciseFilters>(
    () => ({ search: debounced || undefined, category: category ? [category] : undefined, favourites: favourites || undefined, sort: 'name' }),
    [debounced, category, favourites],
  );
  const list = useExerciseList(filters);
  const items = useMemo(() => list.data?.pages.flatMap((p) => p.items) ?? [], [list.data]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityRole="button">
          <AppText variant="body" color="primary">
            Cancel
          </AppText>
        </Pressable>
      ),
    });
  }, [navigation]);

  const single = !!route.params.single;
  const toggle = (e: ExerciseSummary) => {
    if (single) {
      navigation.popTo(route.params.target, { picked: [toPicked(e)] }, { merge: true });
      return;
    }
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(e.id)) next.delete(e.id);
      else next.set(e.id, toPicked(e));
      return next;
    });
  };

  const done = () => navigation.popTo(route.params.target, { picked: [...selected.values()] }, { merge: true });

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <TextField icon="search" placeholder="Search exercises" value={search} onChangeText={setSearch} autoCorrect={false} clearButtonMode="while-editing" returnKeyType="search" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
          <Chip size="sm" label="Favourites" icon={favourites ? 'heart' : 'heart-outline'} selected={favourites} onPress={() => setFavourites((f) => !f)} />
          {EXERCISE_CATEGORIES.map((c) => (
            <Chip key={c} size="sm" label={CATEGORY_META[c].label} selected={category === c} onPress={() => setCategory((cur) => (cur === c ? null : c))} />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={items}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={9}
        removeClippedSubviews
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
        onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          list.isLoading ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : list.error ? (
            <ErrorState compact error={list.error} onRetry={list.refetch} />
          ) : (
            <EmptyState compact icon="search" title="No exercises found" message={favourites ? 'You have no favourites matching this filter.' : 'Try a different search or category.'} />
          )
        }
        ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : undefined}
        renderItem={({ item }) => {
          const on = selected.has(item.id);
          return (
            <Pressable
              onPress={() => toggle(item)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={item.name}
              style={[styles.row, { backgroundColor: on ? colors.primarySoft : colors.surface, borderRadius: radius.lg }]}
            >
              <ExerciseIllustration category={item.category} imageUrl={item.imageUrl} size={46} radius={12} />
              <View style={styles.flex}>
                <AppText variant="headline" numberOfLines={1}>
                  {item.name}
                </AppText>
                <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
                  {CATEGORY_META[item.category].label} · {item.primaryMuscle}
                </AppText>
              </View>
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? colors.primary : colors.textTertiary} />
            </Pressable>
          );
        }}
      />

      {!single && (
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12, backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <Button title={selected.size ? `Add ${selected.size} exercise${selected.size === 1 ? '' : 's'}` : 'Select exercises'} disabled={!selected.size} onPress={done} icon="add" />
      </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  chips: { gap: 8, paddingBottom: 4 },
  list: { padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 },
  loader: { marginVertical: 24 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});

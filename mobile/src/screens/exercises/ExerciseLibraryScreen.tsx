import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CategoryTile } from '../../components/exercise/CategoryTile';
import { ExerciseCard } from '../../components/exercise/ExerciseCard';
import { AppText, Chip, EmptyState, ErrorState, Skeleton, useToast } from '../../components/ui';
import { useExerciseFilters } from '../../context/ExerciseFiltersContext';
import { useHideTabBarOnScroll } from '../../hooks/useHideTabBarOnScroll';
import { useDebounce } from '../../hooks/useDebounce';
import { useCategories, useExerciseList, useToggleFavourite } from '../../hooks/useExercises';
import type { TabScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { preferenceStorage } from '../../services/storage/preferences';
import { useTheme } from '../../theme/ThemeProvider';
import type { ExerciseCategory, ExerciseSummary } from '../../types/api';

export function ExerciseLibraryScreen({ navigation }: TabScreenProps<'ExercisesTab'>) {
  const { colors, radius, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const hideTabBarOnScroll = useHideTabBarOnScroll();
  const toast = useToast();
  const { filters, setFilters, activeCount } = useExerciseFilters();
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const debounced = useDebounce(search.trim(), 300);

  const query = useMemo(() => ({ ...filters, search: debounced || undefined }), [filters, debounced]);
  const list = useExerciseList(query);
  const categories = useCategories();
  const toggleFav = useToggleFavourite();

  const items = useMemo(() => list.data?.pages.flatMap((p) => p.items) ?? [], [list.data]);
  const total = list.data?.pages[0]?.meta.total ?? 0;

  useEffect(() => {
    preferenceStorage.getRecentSearches().then(setRecent);
  }, []);

  const rememberSearch = useCallback(() => {
    if (search.trim().length < 2) return;
    void preferenceStorage.addRecentSearch(search.trim()).then(() => preferenceStorage.getRecentSearches().then(setRecent));
  }, [search]);

  const toggleCategory = (c: ExerciseCategory) => {
    const selected = filters.category?.length === 1 && filters.category[0] === c;
    setFilters({ ...filters, category: selected ? undefined : [c] });
  };

  const onFavourite = useCallback(
    (e: ExerciseSummary) =>
      toggleFav.mutate(
        { id: e.id, isFavourite: !e.isFavourite },
        { onError: (err) => toast(errorMessage(err), 'error') },
      ),
    [toggleFav, toast],
  );

  const renderItem = useCallback(
    ({ item }: { item: ExerciseSummary }) => (
      <ExerciseCard
        exercise={item}
        onPress={() => {
          rememberSearch();
          navigation.navigate('ExerciseDetail', { id: item.id, name: item.name });
        }}
        onToggleFavourite={() => onFavourite(item)}
      />
    ),
    [navigation, onFavourite, rememberSearch],
  );

  const header = (
    <View style={styles.headerWrap}>
      <AppText variant="largeTitle">Exercises</AppText>

      <View style={styles.searchRow}>
        <View style={[styles.search, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}>
          <Ionicons name="search" size={18} color={colors.textTertiary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            onSubmitEditing={rememberSearch}
            placeholder="Search exercises or muscles"
            placeholderTextColor={colors.textTertiary}
            returnKeyType="search"
            autoCorrect={false}
            clearButtonMode="while-editing"
            accessibilityLabel="Search exercises"
            style={[typography.body, styles.searchInput, { color: colors.text }]}
          />
        </View>
        <Pressable
          onPress={() => navigation.navigate('ExerciseFilters')}
          accessibilityLabel={`Filters${activeCount ? `, ${activeCount} active` : ''}`}
          style={[styles.filterBtn, { backgroundColor: activeCount ? colors.primary : colors.surfaceAlt, borderRadius: radius.md }]}
        >
          <Ionicons name="options-outline" size={20} color={activeCount ? colors.onPrimary : colors.text} />
          {activeCount > 0 && (
            <View style={[styles.filterCount, { backgroundColor: colors.text }]}>
              <AppText variant="caption" weight="800" color="textInverse" style={styles.filterCountText}>
                {activeCount}
              </AppText>
            </View>
          )}
        </Pressable>
      </View>

      {searchFocused && !search && recent.length > 0 && (
        <View style={styles.recent}>
          <View style={styles.recentHeader}>
            <AppText variant="footnote" weight="600" color="textSecondary">
              Recent searches
            </AppText>
            <Pressable onPress={() => preferenceStorage.clearRecentSearches().then(() => setRecent([]))} hitSlop={8}>
              <AppText variant="footnote" color="primary">
                Clear
              </AppText>
            </Pressable>
          </View>
          <View style={styles.wrap}>
            {recent.map((r) => (
              <Chip key={r} size="sm" icon="time-outline" label={r} onPress={() => setSearch(r)} />
            ))}
          </View>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories} style={styles.bleed}>
        {categories.isLoading
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} width={128} height={104} radius={18} />)
          : categories.data?.map((c) => (
              <CategoryTile
                key={c.category}
                category={c.category}
                count={c.count}
                selected={filters.category?.length === 1 && filters.category[0] === c.category}
                onPress={() => toggleCategory(c.category)}
              />
            ))}
      </ScrollView>

      <View style={styles.quickFilters}>
        <Chip label="All" selected={!filters.favourites} onPress={() => setFilters({ ...filters, favourites: undefined })} />
        <Chip label="Favourites" icon="heart" selected={!!filters.favourites} onPress={() => setFilters({ ...filters, favourites: true })} />
        <View style={styles.flex} />
        {!list.isLoading && (
          <AppText variant="footnote" color="textTertiary">
            {total} {total === 1 ? 'exercise' : 'exercises'}
          </AppText>
        )}
      </View>
    </View>
  );

  const empty = list.isLoading ? (
    <View style={styles.listGap}>
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} height={84} radius={16} />
      ))}
    </View>
  ) : list.error ? (
    <ErrorState compact error={list.error} onRetry={() => void list.refetch()} />
  ) : filters.favourites && !debounced ? (
    <EmptyState compact icon="heart-outline" title="No favourites yet" message="Tap the heart on any exercise to save it here." />
  ) : (
    <EmptyState
      compact
      icon="search"
      title="No exercises found"
      message="Try a different search or adjust your filters."
      actionLabel={activeCount ? 'Clear filters' : undefined}
      onAction={activeCount ? () => setFilters({ sort: 'name' }) : undefined}
    />
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 100 }]}
      data={items}
      keyExtractor={(e) => e.id}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ItemSeparatorComponent={Separator}
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={9}
      removeClippedSubviews
      onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
      onEndReachedThreshold={0.4}
      onScroll={hideTabBarOnScroll}
      scrollEventThrottle={16}
      ListFooterComponent={list.isFetchingNextPage ? <ActivityIndicator style={styles.footerSpinner} color={colors.primary} /> : undefined}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={list.isRefetching && !list.isFetchingNextPage} onRefresh={() => void list.refetch()} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  headerWrap: { gap: 16, marginBottom: 16 },
  searchRow: { flexDirection: 'row', gap: 10 },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 46 },
  searchInput: { flex: 1, paddingVertical: 0 },
  filterBtn: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  filterCount: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  filterCountText: { fontSize: 10, lineHeight: 12 },
  recent: { gap: 8 },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bleed: { marginHorizontal: -16 },
  categories: { paddingHorizontal: 16, gap: 10 },
  quickFilters: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  separator: { height: 10 },
  listGap: { gap: 10 },
  footerSpinner: { marginVertical: 20 },
});

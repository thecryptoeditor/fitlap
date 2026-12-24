import { Ionicons } from '@expo/vector-icons';
import React, { useLayoutEffect, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useWeightHistory } from '../../hooks/useWeights';
import type { RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import type { WeightRecord, WeightUnit } from '../../types/api';
import { formatWeightDelta, longDate, weightValue } from '../../utils/format';

/** Every weigh-in, newest first. Tap an entry to edit or delete it. */
export function WeightHistoryScreen({ navigation }: RootScreenProps<'WeightHistory'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const unit = useUnit();
  const history = useWeightHistory(40);
  const items = useMemo(() => history.data?.pages.flatMap((p) => p.items) ?? [], [history.data]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={() => navigation.navigate('WeightEntry')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Log weight">
          <Ionicons name="add" size={28} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation, colors]);

  if (history.isLoading) return <LoadingState />;
  if (history.error && !history.data) return <ErrorState error={history.error} onRetry={history.refetch} />;

  return (
    <FlatList
      data={items}
      keyExtractor={(r) => r.id}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={history.isRefetching && !history.isFetchingNextPage} onRefresh={() => void history.refetch()} tintColor={colors.primary} />}
      onEndReached={() => history.hasNextPage && !history.isFetchingNextPage && history.fetchNextPage()}
      onEndReachedThreshold={0.4}
      ListEmptyComponent={
        <EmptyState icon="scale-outline" title="No weigh-ins yet" message="Log your weight regularly to see how it changes over time." actionLabel="Log weight" onAction={() => navigation.navigate('WeightEntry')} />
      }
      ListFooterComponent={history.isFetchingNextPage ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : undefined}
      renderItem={({ item, index }) => (
        <WeightRow record={item} unit={unit} first={index === 0} last={index === items.length - 1} onPress={() => navigation.navigate('WeightEntry', { id: item.id })} />
      )}
    />
  );
}

/** Shared row for weight lists (history screen and the Progress tab). */
export function WeightRow({ record, unit, onPress, first, last }: { record: WeightRecord; unit: WeightUnit; onPress: () => void; first?: boolean; last?: boolean }) {
  const { colors, radius } = useTheme();
  const change = record.changeKg;
  const tone = change == null || Math.abs(change) < 0.05 ? 'textTertiary' : change < 0 ? 'success' : 'warning';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${weightValue(record.weightKg, unit)} ${unit} on ${longDate(record.recordedAt)}`}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
          borderTopLeftRadius: first ? radius.lg : 0,
          borderTopRightRadius: first ? radius.lg : 0,
          borderBottomLeftRadius: last ? radius.lg : 0,
          borderBottomRightRadius: last ? radius.lg : 0,
          borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.flex}>
        <AppText variant="callout" weight="600">
          {longDate(record.recordedAt)}
        </AppText>
        {!!record.note && (
          <AppText variant="caption" color="textTertiary" numberOfLines={1}>
            {record.note}
          </AppText>
        )}
      </View>
      <View style={styles.right}>
        <AppText variant="headline" weight="700">
          {weightValue(record.weightKg, unit)} <AppText variant="footnote" color="textSecondary">{unit}</AppText>
        </AppText>
        <AppText variant="caption" weight="700" color={tone}>
          {change == null ? 'First entry' : Math.abs(change) < 0.05 ? 'No change' : formatWeightDelta(change, unit)}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16 },
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 60 },
  right: { alignItems: 'flex-end', gap: 1 },
  loader: { marginVertical: 20 },
});

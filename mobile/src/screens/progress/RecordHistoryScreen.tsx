import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Card, EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useRecordHistory } from '../../hooks/useProgress';
import type { RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import { longDate } from '../../utils/format';
import { RECORD_LABEL, recordValue } from '../../utils/records';

/** Every personal record that beat an earlier best, newest first. */
export function RecordHistoryScreen({ navigation }: RootScreenProps<'RecordHistory'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const unit = useUnit();
  const history = useRecordHistory();
  const items = useMemo(() => history.data?.pages.flatMap((p) => p.items) ?? [], [history.data]);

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
      ListEmptyComponent={<EmptyState icon="trophy-outline" title="No achievements yet" message="Beat one of your previous bests and it will be recorded here." />}
      ListFooterComponent={history.isFetchingNextPage ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : undefined}
      renderItem={({ item }) => {
        const gain = item.previousValue != null ? item.value - item.previousValue : null;
        return (
          <Card style={styles.row} onPress={() => navigation.navigate('ExerciseProgress', { id: item.exerciseId, name: item.exerciseName })} accessibilityLabel={`${item.exerciseName}, ${RECORD_LABEL[item.type]}`}>
            <View style={[styles.icon, { backgroundColor: colors.warningSoft }]}>
              <MaterialCommunityIcons name="trophy" size={20} color={colors.warning} />
            </View>
            <View style={styles.flex}>
              <AppText variant="subhead" weight="700" numberOfLines={1}>
                {item.exerciseName}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                {RECORD_LABEL[item.type]} · {longDate(item.achievedAt)}
              </AppText>
            </View>
            <View style={styles.right}>
              <AppText variant="headline" weight="800" color="warning">
                {recordValue(item.type, item.value, unit)}
              </AppText>
              {gain != null && gain > 0 && (
                <AppText variant="caption" weight="700" color="success">
                  +{recordValue(item.type, gain, unit)}
                </AppText>
              )}
            </View>
          </Card>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  right: { alignItems: 'flex-end', gap: 1 },
  loader: { marginVertical: 20 },
});

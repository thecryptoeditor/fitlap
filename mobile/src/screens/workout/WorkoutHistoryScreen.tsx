import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SessionCard } from '../../components/workout/SessionCard';
import { AppText, EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useSessionHistory } from '../../hooks/useWorkouts';
import type { RootScreenProps } from '../../navigation/types';
import { useTheme } from '../../theme/ThemeProvider';
import type { SessionSummary } from '../../types/api';

type Row = { kind: 'header'; key: string; label: string } | { kind: 'session'; key: string; session: SessionSummary };

const monthLabel = (iso: string) => new Date(iso).toLocaleDateString([], { month: 'long', year: 'numeric' });

/** All completed workouts, newest first, grouped by month. */
export function WorkoutHistoryScreen({ navigation }: RootScreenProps<'WorkoutHistory'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const unit = useUnit();
  const history = useSessionHistory();

  const rows = useMemo<Row[]>(() => {
    const sessions = history.data?.pages.flatMap((p) => p.items) ?? [];
    const out: Row[] = [];
    let current = '';
    for (const s of sessions) {
      const label = monthLabel(s.startedAt);
      if (label !== current) {
        current = label;
        out.push({ kind: 'header', key: `h-${label}`, label });
      }
      out.push({ kind: 'session', key: s.id, session: s });
    }
    return out;
  }, [history.data]);

  if (history.isLoading) return <LoadingState />;
  if (history.error && !history.data) return <ErrorState error={history.error} onRetry={history.refetch} />;

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.key}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={history.isRefetching && !history.isFetchingNextPage} onRefresh={() => void history.refetch()} tintColor={colors.primary} />}
      onEndReached={() => history.hasNextPage && !history.isFetchingNextPage && history.fetchNextPage()}
      onEndReachedThreshold={0.4}
      ListEmptyComponent={
        <EmptyState icon="time-outline" title="No workouts yet" message="Completed and logged workouts will show up here." actionLabel="Start a workout" onAction={() => navigation.navigate('Main', { screen: 'WorkoutTab' })} />
      }
      ListFooterComponent={history.isFetchingNextPage ? <ActivityIndicator color={colors.primary} style={styles.loader} /> : undefined}
      renderItem={({ item }) =>
        item.kind === 'header' ? (
          <AppText variant="overline" color="textTertiary" style={styles.header}>
            {item.label}
          </AppText>
        ) : (
          <SessionCard session={item.session} unit={unit} onPress={() => navigation.navigate('SessionDetail', { id: item.session.id })} />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  header: { marginTop: 8, marginHorizontal: 4 },
  loader: { marginVertical: 20 },
});

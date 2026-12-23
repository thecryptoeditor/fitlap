import React from 'react';
import { Card, EmptyState, Screen } from '../../components/ui';
import type { TabScreenProps } from '../../navigation/types';

/** Phase 2 adds weight tracking; Phase 3 adds analytics, records, goals and calendar. */
export function ProgressScreen({ navigation }: TabScreenProps<'ProgressTab'>) {
  return (
    <Screen title="Progress" subtitle="Weight, records, analytics and goals">
      <Card>
        <EmptyState
          compact
          icon="stats-chart-outline"
          title="Weight tracking is coming next"
          message="Dated weight logs with 7-day to 1-year graphs arrive in Phase 2. Until then you can update your current weight from your profile."
          actionLabel="Update weight"
          onAction={() => navigation.navigate('EditProfile')}
        />
      </Card>
    </Screen>
  );
}

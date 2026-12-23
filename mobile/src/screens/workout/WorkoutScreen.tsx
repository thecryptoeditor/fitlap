import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, EmptyState, Screen } from '../../components/ui';
import { useFavourites } from '../../hooks/useExercises';
import type { TabScreenProps } from '../../navigation/types';

/** Phase 2 adds workout creation, live sessions and history here. */
export function WorkoutScreen({ navigation }: TabScreenProps<'WorkoutTab'>) {
  const favourites = useFavourites();
  return (
    <Screen title="Workout" subtitle="Plan, start and log your sessions">
      <Card>
        <EmptyState
          compact
          icon="barbell-outline"
          title="Workout logging is coming next"
          message="Custom workouts, live sessions with sets, reps & rest timers, templates and history arrive in Phase 2."
          actionLabel="Browse exercises"
          onAction={() => navigation.navigate('ExercisesTab')}
        />
      </Card>
      {!!favourites.data?.length && (
        <View style={styles.favs}>
          <AppText variant="title3">Your favourites</AppText>
          {favourites.data.slice(0, 5).map((f) => (
            <Card key={f.id} onPress={() => navigation.navigate('ExerciseDetail', { id: f.exercise.id, name: f.exercise.name })}>
              <AppText variant="headline">{f.exercise.name}</AppText>
              <AppText variant="footnote" color="textSecondary">
                {f.exercise.recommendedSets} × {f.exercise.recommendedReps}
              </AppText>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ favs: { gap: 10 } });

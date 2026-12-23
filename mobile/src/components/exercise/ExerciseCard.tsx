import { Ionicons } from '@expo/vector-icons';
import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import type { ExerciseSummary } from '../../types/api';
import { label } from '../../utils/format';
import { AppText } from '../ui/AppText';
import { Badge, difficultyTone } from '../ui/Badge';
import { PressableScale } from '../ui/PressableScale';
import { ExerciseIllustration } from './ExerciseIllustration';

export interface ExerciseCardProps {
  exercise: ExerciseSummary;
  onPress: () => void;
  onToggleFavourite?: () => void;
}

/** Row card used in the exercise library and favourites lists. */
export const ExerciseCard = memo(function ExerciseCard({ exercise, onPress, onToggleFavourite }: ExerciseCardProps) {
  const { colors, radius } = useTheme();
  const equipment = exercise.equipment.filter((e) => e !== 'none').map(label).join(', ') || 'Bodyweight';
  return (
    <PressableScale onPress={onPress} accessibilityLabel={exercise.name} style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.lg }]}>
      <ExerciseIllustration category={exercise.category} imageUrl={exercise.imageUrl} size={60} radius={14} />
      <View style={styles.body}>
        <AppText variant="headline" numberOfLines={1}>
          {exercise.name}
        </AppText>
        <AppText variant="footnote" color="textSecondary" numberOfLines={1}>
          {exercise.primaryMuscle} · {equipment}
        </AppText>
        <View style={styles.badges}>
          <Badge label={label(exercise.difficulty)} tone={difficultyTone(exercise.difficulty)} />
          {exercise.isCustom && <Badge label="Custom" tone="accent" />}
        </View>
      </View>
      {onToggleFavourite && (
        <Pressable
          onPress={onToggleFavourite}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={exercise.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          style={styles.fav}
        >
          <Ionicons name={exercise.isFavourite ? 'heart' : 'heart-outline'} size={22} color={exercise.isFavourite ? colors.danger : colors.textTertiary} />
        </Pressable>
      )}
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 14 },
  body: { flex: 1, gap: 3 },
  badges: { flexDirection: 'row', gap: 6, marginTop: 4 },
  fav: { padding: 4 },
});

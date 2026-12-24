import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useLayoutEffect } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ExerciseIllustration } from '../../components/exercise/ExerciseIllustration';
import { CATEGORY_META } from '../../components/exercise/categoryMeta';
import { AppText, Badge, Button, Card, Chip, ErrorState, LoadingState, Screen, difficultyTone, useToast } from '../../components/ui';
import { useExercise, useToggleFavourite } from '../../hooks/useExercises';
import type { RootScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import { formatClock, label } from '../../utils/format';

export function ExerciseDetailScreen({ route, navigation }: RootScreenProps<'ExerciseDetail'>) {
  const { colors } = useTheme();
  const toast = useToast();
  const { data: ex, error, isLoading, refetch } = useExercise(route.params.id);
  const toggleFav = useToggleFavourite();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: ex
        ? () => (
            <Pressable
              hitSlop={10}
              accessibilityLabel={ex.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
              onPress={() =>
                toggleFav.mutate(
                  { id: ex.id, isFavourite: !ex.isFavourite },
                  {
                    onSuccess: () => toast(ex.isFavourite ? 'Removed from favourites' : 'Added to favourites'),
                    onError: (e) => toast(errorMessage(e), 'error'),
                  },
                )
              }
            >
              <Ionicons name={ex.isFavourite ? 'heart' : 'heart-outline'} size={24} color={ex.isFavourite ? colors.danger : colors.text} />
            </Pressable>
          )
        : undefined,
    });
  }, [navigation, ex, colors, toggleFav, toast]);

  if (isLoading) return <LoadingState />;
  if (error || !ex) {
    return (
      <Screen underHeader>
        <ErrorState error={error} onRetry={refetch} />
      </Screen>
    );
  }

  const stats = [
    { icon: 'layers-outline' as const, label: 'Sets', value: String(ex.recommendedSets) },
    { icon: 'repeat' as const, label: ex.type === 'cardio' ? 'Duration' : 'Reps', value: ex.recommendedReps },
    { icon: 'timer-outline' as const, label: 'Rest', value: ex.restSeconds ? formatClock(ex.restSeconds) : '—' },
  ];

  return (
    <Screen underHeader>
      <Animated.View entering={FadeInDown.duration(350)}>
        <ExerciseIllustration category={ex.category} imageUrl={ex.imageUrl} size="100%" radius={24} iconSize={84} style={styles.hero} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(60).duration(350)} style={styles.titleBlock}>
        <View style={styles.badges}>
          <Badge label={CATEGORY_META[ex.category].label} tone="primary" />
          <Badge label={label(ex.difficulty)} tone={difficultyTone(ex.difficulty)} />
          <Badge label={label(ex.type)} tone="accent" />
          {ex.isCustom && <Badge label="Custom" tone="info" />}
        </View>
        <AppText variant="title1">{ex.name}</AppText>
        {!!ex.description && (
          <AppText variant="callout" color="textSecondary">
            {ex.description}
          </AppText>
        )}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120).duration(350)} style={styles.stats}>
        {stats.map((s) => (
          <Card key={s.label} style={styles.stat}>
            <Ionicons name={s.icon} size={20} color={colors.primary} />
            <AppText variant="headline" weight="800" numberOfLines={1} adjustsFontSizeToFit>
              {s.value}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {s.label}
            </AppText>
          </Card>
        ))}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(180).duration(350)}>
        <Card style={styles.section}>
          <AppText variant="headline">Muscles worked</AppText>
          <View style={styles.muscleRow}>
            <MaterialCommunityIcons name="target" size={18} color={colors.primary} />
            <AppText variant="subhead" weight="700">
              {ex.primaryMuscle}
            </AppText>
            <AppText variant="caption" color="textTertiary">
              Primary
            </AppText>
          </View>
          {ex.secondaryMuscles.length > 0 && (
            <View style={styles.wrap}>
              {ex.secondaryMuscles.map((m) => (
                <Chip key={m} label={m} size="sm" />
              ))}
            </View>
          )}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <AppText variant="headline">Equipment</AppText>
          <View style={styles.wrap}>
            {ex.equipment.map((e) => (
              <Chip key={e} label={label(e)} size="sm" icon={e === 'none' ? 'body-outline' : 'barbell-outline'} />
            ))}
          </View>
        </Card>
      </Animated.View>

      {ex.instructions.length > 0 && (
        <Animated.View entering={FadeInDown.delay(240).duration(350)}>
          <Card style={styles.section}>
            <AppText variant="headline">How to do it</AppText>
            {ex.instructions.map((step, i) => (
              <View key={i} style={styles.step}>
                <View style={[styles.stepNum, { backgroundColor: colors.primarySoft }]}>
                  <AppText variant="footnote" weight="800" color="primary">
                    {i + 1}
                  </AppText>
                </View>
                <AppText variant="callout" style={styles.flex}>
                  {step}
                </AppText>
              </View>
            ))}
          </Card>
        </Animated.View>
      )}

      {ex.tips.length > 0 && (
        <Card style={[styles.section, { backgroundColor: colors.warningSoft }]}>
          <View style={styles.muscleRow}>
            <Ionicons name="bulb-outline" size={18} color={colors.warning} />
            <AppText variant="headline">Tips</AppText>
          </View>
          {ex.tips.map((t, i) => (
            <AppText key={i} variant="subhead" color="textSecondary">
              • {t}
            </AppText>
          ))}
        </Card>
      )}

      {ex.videoUrl && <Button title="Watch demonstration" icon="play" variant="secondary" onPress={() => Linking.openURL(ex.videoUrl!)} />}
      <Button title="Your progress" icon="trending-up" variant="secondary" onPress={() => navigation.navigate('ExerciseProgress', { id: ex.id, name: ex.name })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { aspectRatio: 16 / 10, height: undefined },
  titleBlock: { gap: 10 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14 },
  section: { gap: 12 },
  muscleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});

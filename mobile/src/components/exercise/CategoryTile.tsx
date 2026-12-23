import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { categoryGradients } from '../../theme/colors';
import type { ExerciseCategory } from '../../types/api';
import { AppText } from '../ui/AppText';
import { PressableScale } from '../ui/PressableScale';
import { CATEGORY_META } from './categoryMeta';

export function CategoryTile({ category, count, selected, onPress }: { category: ExerciseCategory; count?: number; selected?: boolean; onPress: () => void }) {
  const meta = CATEGORY_META[category];
  return (
    <PressableScale onPress={onPress} haptic accessibilityLabel={`${meta.label}, ${count ?? 0} exercises`} accessibilityState={{ selected: !!selected }} style={styles.tile}>
      <LinearGradient colors={categoryGradients[category]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.gradient, selected && styles.selected]}>
        <MaterialCommunityIcons name={meta.icon} size={26} color="#FFFFFF" />
        <View>
          <AppText variant="subhead" weight="700" color="#FFFFFF">
            {meta.label}
          </AppText>
          {count != null && (
            <AppText variant="caption" color="rgba(255,255,255,0.85)">
              {count} exercises
            </AppText>
          )}
        </View>
      </LinearGradient>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { width: 128 },
  gradient: { height: 104, borderRadius: 18, padding: 12, justifyContent: 'space-between' },
  selected: { borderWidth: 3, borderColor: '#FFFFFF' },
});

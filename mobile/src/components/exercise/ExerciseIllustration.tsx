import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { categoryGradients } from '../../theme/colors';
import type { ExerciseCategory } from '../../types/api';
import { CATEGORY_META } from './categoryMeta';

/**
 * Exercise artwork: the exercise image when one exists, otherwise a category gradient
 * with decorative rings and an icon, so every exercise has a consistent visual.
 */
export function ExerciseIllustration({
  category,
  imageUrl,
  size = 56,
  iconSize,
  radius = 16,
  style,
}: {
  category: ExerciseCategory;
  imageUrl?: string | null;
  size?: number | '100%';
  iconSize?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const box: ViewStyle = { width: size, height: size === '100%' ? '100%' : size, borderRadius: radius, overflow: 'hidden' };
  if (imageUrl) return <Image source={{ uri: imageUrl }} style={[box, style] as never} contentFit="cover" transition={200} />;
  const numeric = typeof size === 'number' ? size : 220;
  return (
    <View style={[box, style]}>
      <LinearGradient colors={categoryGradients[category]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.center]}>
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
          <Circle cx="88" cy="12" r="30" fill="#FFFFFF" fillOpacity={0.12} />
          <Circle cx="8" cy="96" r="22" fill="#FFFFFF" fillOpacity={0.1} />
        </Svg>
        <MaterialCommunityIcons name={CATEGORY_META[category].icon} size={iconSize ?? numeric * 0.48} color="#FFFFFF" />
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });

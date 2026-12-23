import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';

export function ProgressBar({ progress, color, height = 8 }: { progress: number; color?: string; height?: number }) {
  const { colors } = useTheme();
  const width = useSharedValue(0);
  useEffect(() => {
    width.set(withTiming(Math.max(0, Math.min(100, progress)), { duration: 800, easing: Easing.out(Easing.cubic) }));
  }, [progress, width]);
  const style = useAnimatedStyle(() => ({ width: `${width.value}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress) }}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color ?? colors.primary }, style]} />
    </View>
  );
}

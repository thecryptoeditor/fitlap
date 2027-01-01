import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

/** The fitlap mark: an open lap ring with a dot in the gap. Drawn on a 24px grid. */
export function LogoMark({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      <Path d="M19.24 10.06A7.5 7.5 0 1 1 13.94 4.76" fill="none" stroke={color} strokeWidth={2.9} strokeLinecap="round" />
      <Circle cx={17.3} cy={6.7} r={1.75} fill={color} />
    </Svg>
  );
}

/** The mark on the brand gradient in a rounded tile, the same badge as the app icon. */
export function LogoBadge({ size = 56 }: { size?: number }) {
  return (
    <LinearGradient colors={['#FF7A3D', '#FF3D54']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.badge, { width: size, height: size, borderRadius: size * 0.3 }]}>
      <LogoMark size={size * 0.58} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
});

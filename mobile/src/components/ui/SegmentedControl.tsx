import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

export interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** iOS-style segmented control with an animated sliding thumb. */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const { colors, radius, dark, shadows } = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segment = width / options.length;

  const thumb = useAnimatedStyle(() => ({
    width: segment - 4,
    transform: [{ translateX: withSpring(index * segment + 2, { damping: 22, stiffness: 260 }) }],
  }));

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md }]}
      accessibilityRole="tablist"
    >
      {width > 0 && (
        <Animated.View
          style={[styles.thumb, { backgroundColor: dark ? colors.surfaceElevated : colors.surface, borderRadius: radius.md - 2 }, !dark && shadows.card, thumb]}
        />
      )}
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            style={styles.segment}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) void Haptics.selectionAsync();
              onChange(o.value);
            }}
          >
            <AppText variant="footnote" weight={selected ? '700' : '500'} color={selected ? 'text' : 'textSecondary'}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', height: 36, padding: 2 },
  thumb: { position: 'absolute', top: 2, bottom: 2, left: 0 },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

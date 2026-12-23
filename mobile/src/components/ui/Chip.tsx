import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  size?: 'sm' | 'md';
}

export function Chip({ label, selected, onPress, icon, size = 'md' }: ChipProps) {
  const { colors, radius } = useTheme();
  const fg = selected ? colors.onPrimary : colors.text;
  return (
    <PressableScale
      onPress={onPress}
      haptic
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={[
        styles.chip,
        {
          height: size === 'sm' ? 30 : 36,
          paddingHorizontal: size === 'sm' ? 12 : 14,
          borderRadius: radius.pill,
          backgroundColor: selected ? colors.primary : colors.surfaceAlt,
        },
      ]}
    >
      {icon && <Ionicons name={icon} size={14} color={fg} />}
      <AppText variant={size === 'sm' ? 'caption' : 'footnote'} weight="600" color={fg}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});

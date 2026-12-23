import React from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { PressableScale } from './PressableScale';

export interface CardProps extends ViewProps {
  onPress?: () => void;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Rounded surface card. Becomes tappable (with press animation) when `onPress` is given. */
export function Card({ onPress, padded = true, style, children, accessibilityLabel, ...rest }: CardProps) {
  const { colors, radius, spacing, shadows, dark } = useTheme();
  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: padded ? spacing.lg : 0,
    ...(dark ? { borderWidth: 1, borderColor: colors.border } : shadows.card),
  };
  if (onPress) {
    return (
      <PressableScale onPress={onPress} accessibilityLabel={accessibilityLabel} style={[base, style]}>
        {children}
      </PressableScale>
    );
  }
  return (
    <View {...rest} style={[base, style]}>
      {children}
    </View>
  );
}

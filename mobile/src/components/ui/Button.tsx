import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const HEIGHT: Record<Size, number> = { sm: 36, md: 48, lg: 56 };

export function Button({ title, onPress, variant = 'primary', size = 'lg', icon, loading, disabled, fullWidth = true, style, accessibilityLabel }: ButtonProps) {
  const { colors, radius, gradient } = useTheme();
  const inactive = disabled || loading;

  const fg = {
    primary: colors.onPrimary,
    secondary: colors.text,
    ghost: colors.primary,
    danger: colors.onPrimary,
    outline: colors.text,
  }[variant];

  const container: ViewStyle = {
    height: HEIGHT[size],
    borderRadius: radius.lg,
    paddingHorizontal: size === 'sm' ? 14 : 20,
    // Compact buttons sit centred (empty states, error screens); pass style={{ alignSelf: 'flex-start' }} to override.
    alignSelf: fullWidth ? 'stretch' : 'center',
    overflow: 'hidden',
    opacity: inactive ? 0.55 : 1,
    backgroundColor:
      variant === 'secondary' ? colors.surfaceAlt : variant === 'danger' ? colors.danger : variant === 'outline' ? 'transparent' : 'transparent',
    borderWidth: variant === 'outline' ? StyleSheet.hairlineWidth * 2 : 0,
    borderColor: colors.border,
  };

  return (
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      haptic
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={[container, style]}
    >
      {variant === 'primary' && <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={size === 'sm' ? 16 : 20} color={fg} />}
            <AppText variant={size === 'sm' ? 'footnote' : 'headline'} weight="700" color={fg}>
              {title}
            </AppText>
          </>
        )}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});

import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { Button } from './Button';

/** Empty, loading and error states used consistently across every screen. */

export function EmptyState({
  icon = 'sparkles',
  title,
  message,
  actionLabel,
  onAction,
  compact,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.center, compact ? styles.compact : styles.full]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={28} color={colors.primary} />
      </View>
      <AppText variant="headline" align="center">
        {title}
      </AppText>
      {message && (
        <AppText variant="subhead" color="textSecondary" align="center" style={styles.message}>
          {message}
        </AppText>
      )}
      {actionLabel && onAction && <Button title={actionLabel} onPress={onAction} fullWidth={false} size="md" style={styles.action} />}
    </View>
  );
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const { colors } = useTheme();
  const offline = (error as { isNetwork?: boolean })?.isNetwork;
  return (
    <View style={[styles.center, compact ? styles.compact : styles.full]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'} size={28} color={colors.danger} />
      </View>
      <AppText variant="headline" align="center">
        {offline ? "You're offline" : 'Something went wrong'}
      </AppText>
      <AppText variant="subhead" color="textSecondary" align="center" style={styles.message}>
        {errorMessage(error)}
      </AppText>
      {onRetry && <Button title="Try again" icon="refresh" variant="secondary" size="md" fullWidth={false} onPress={onRetry} style={styles.action} />}
    </View>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.center, styles.full]} accessibilityLabel={label ?? 'Loading'}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label && (
        <AppText variant="subhead" color="textSecondary" style={styles.message}>
          {label}
        </AppText>
      )}
    </View>
  );
}

/** Pulsing placeholder block for skeleton screens. */
export function Skeleton({ width = '100%', height = 16, radius = 8, style }: { width?: DimensionValue; height?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    opacity.set(withRepeat(withTiming(1, { duration: 700 }), -1, true));
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: colors.surfaceAlt }, animated, style]} />;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  full: { flex: 1, paddingVertical: 64 },
  compact: { paddingVertical: 24 },
  iconWrap: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  message: { marginTop: 6, maxWidth: 300 },
  action: { marginTop: 18 },
});

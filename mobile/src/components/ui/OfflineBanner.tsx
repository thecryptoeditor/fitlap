import { Ionicons } from '@expo/vector-icons';
import { onlineManager } from '@tanstack/react-query';
import React, { useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

const subscribe = (cb: () => void) => onlineManager.subscribe(cb);
const getOnline = () => onlineManager.isOnline();

/** True while the device has a usable connection (driven by expo-network via onlineManager). */
export function useIsOnline() {
  return useSyncExternalStore(subscribe, getOnline, getOnline);
}

/** Floating pill above the tab bar while offline. Cached data stays visible underneath. */
export function OfflineBanner() {
  const online = useIsOnline();
  const insets = useSafeAreaInsets();
  const { colors, shadows } = useTheme();

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wrap, { paddingBottom: insets.bottom + 64 }]}>
      {!online && (
        <Animated.View
          entering={FadeInDown.springify().damping(18)}
          exiting={FadeOutDown.duration(200)}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[styles.pill, shadows.floating, { backgroundColor: colors.text }]}
        >
          <Ionicons name="cloud-offline" size={16} color={colors.background} />
          <AppText variant="footnote" weight="600" color={colors.background}>
            {"You're offline. Showing saved data."}
          </AppText>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { justifyContent: 'flex-end', alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999 },
});

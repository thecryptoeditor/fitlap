import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

type ToastType = 'success' | 'error' | 'info';
interface ToastState {
  id: number;
  type: ToastType;
  message: string;
}

const ToastContext = createContext<((message: string, type?: ToastType) => void) | null>(null);

/** Lightweight success/error banner shown at the top of the screen. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { colors, radius, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((message: string, type: ToastType = 'success') => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ id: Date.now(), type, message });
    void Haptics.notificationAsync(type === 'error' ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success);
    timer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const tone = toast?.type === 'error' ? colors.danger : toast?.type === 'info' ? colors.info : colors.success;
  const icon = toast?.type === 'error' ? 'alert-circle' : toast?.type === 'info' ? 'information-circle' : 'checkmark-circle';

  return (
    <ToastContext.Provider value={show}>
      {children}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 8 }]}>
        {toast && (
          <Animated.View
            key={toast.id}
            entering={FadeInUp.springify().damping(18)}
            exiting={FadeOutUp.duration(200)}
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            style={[styles.toast, shadows.floating, { backgroundColor: colors.surfaceElevated, borderRadius: radius.lg, borderColor: colors.border }]}
          >
            <Ionicons name={icon} size={22} color={tone} />
            <AppText variant="subhead" weight="600" style={styles.text}>
              {toast.message}
            </AppText>
          </Animated.View>
        )}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  toast: { marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderWidth: StyleSheet.hairlineWidth },
  text: { flex: 1 },
});

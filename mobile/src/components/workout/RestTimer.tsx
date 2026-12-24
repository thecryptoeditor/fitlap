import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useNow } from '../../hooks/useNow';
import { useTheme } from '../../theme/ThemeProvider';
import { formatClock } from '../../utils/format';
import { AppText } from '../ui/AppText';
import { ProgressBar } from '../ui/ProgressBar';

export interface RestState {
  endsAt: number;
  total: number;
}

/** Floating rest countdown shown after a set is ticked off. Buzzes once when rest is over. */
export function RestTimer({ rest, onChange }: { rest: RestState; onChange: (rest: RestState | null) => void }) {
  const { colors, radius, shadows } = useTheme();
  const now = useNow(250);
  const remaining = Math.max(0, Math.ceil((rest.endsAt - now) / 1000));
  const notified = useRef(false);

  useEffect(() => {
    notified.current = false;
  }, [rest.endsAt]);

  useEffect(() => {
    if (remaining === 0 && !notified.current) {
      notified.current = true;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const t = setTimeout(() => onChange(null), 1500);
      return () => clearTimeout(t);
    }
  }, [remaining, onChange]);

  const adjust = (seconds: number) => {
    const endsAt = Math.max(Date.now(), rest.endsAt + seconds * 1000);
    onChange({ endsAt, total: Math.max(1, rest.total + seconds) });
  };

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(18)}
      exiting={FadeOutDown.duration(200)}
      style={[styles.wrap, shadows.floating, { backgroundColor: colors.surfaceElevated, borderRadius: radius.xl, borderColor: colors.border }]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.row}>
        <Ionicons name="timer-outline" size={22} color={colors.primary} />
        <View style={styles.flex}>
          <AppText variant="caption" color="textSecondary">
            {remaining === 0 ? 'Rest over — next set!' : 'Rest'}
          </AppText>
          <AppText variant="title3" weight="800" style={styles.clock}>
            {formatClock(remaining)}
          </AppText>
        </View>
        <TimerButton label="−15" onPress={() => adjust(-15)} />
        <TimerButton label="+15" onPress={() => adjust(15)} />
        <TimerButton label="Skip" onPress={() => onChange(null)} primary />
      </View>
      <ProgressBar progress={(remaining / rest.total) * 100} height={4} />
    </Animated.View>
  );
}

function TimerButton({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label === 'Skip' ? 'Skip rest' : `${label} seconds`}
      style={[styles.btn, { borderRadius: radius.md, backgroundColor: primary ? colors.primary : colors.surfaceAlt }]}
    >
      <AppText variant="footnote" weight="700" color={primary ? 'onPrimary' : 'text'}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, bottom: 0, padding: 14, gap: 10, borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  clock: { fontVariant: ['tabular-nums'] },
  btn: { height: 36, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
});

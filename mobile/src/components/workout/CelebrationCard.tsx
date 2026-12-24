import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from '../ui/AppText';

const SPARKS = [
  { x: -78, y: -36, size: 8 },
  { x: 74, y: -44, size: 6 },
  { x: -64, y: 34, size: 5 },
  { x: 82, y: 26, size: 7 },
  { x: 0, y: -62, size: 5 },
];

/** Shown at the top of the summary right after finishing a workout. */
export function CelebrationCard({ records, sets }: { records: number; sets: number }) {
  const { gradient, radius } = useTheme();
  const glow = useSharedValue(0);

  useEffect(() => {
    glow.set(withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 900 })), 3, false));
  }, [glow]);

  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.15 + glow.value * 0.25, transform: [{ scale: 1 + glow.value * 0.18 }] }));

  return (
    <Animated.View entering={FadeIn.duration(250)} accessible accessibilityRole="summary" accessibilityLabel={`Workout complete. ${sets} sets.${records ? ` ${records} new personal records.` : ''}`}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, { borderRadius: radius.xl }]}>
        <View style={styles.badgeWrap}>
          <Animated.View style={[styles.glow, glowStyle]} />
          {SPARKS.map((s, i) => (
            <Spark key={i} {...s} delay={250 + i * 70} />
          ))}
          <Animated.View entering={ZoomIn.springify().damping(9).delay(120)} style={styles.badge}>
            <MaterialCommunityIcons name={records ? 'trophy' : 'arm-flex'} size={34} color="#FFFFFF" />
          </Animated.View>
        </View>
        <AppText variant="title2" color="#FFFFFF" align="center">
          Workout complete!
        </AppText>
        <AppText variant="subhead" color="rgba(255,255,255,0.85)" align="center">
          {records ? `${records} new personal record${records === 1 ? '' : 's'}. Outstanding.` : `${sets} sets done. Consistency builds strength.`}
        </AppText>
      </LinearGradient>
    </Animated.View>
  );
}

function Spark({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) })));
  }, [t, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.7 ? t.value / 0.7 : (1 - t.value) / 0.3,
    transform: [{ translateX: x * t.value }, { translateY: y * t.value }, { scale: 0.4 + t.value * 0.6 }],
  }));
  return <Animated.View style={[styles.spark, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

const styles = StyleSheet.create({
  card: { paddingVertical: 22, paddingHorizontal: 20, alignItems: 'center', gap: 4 },
  badgeWrap: { width: 96, height: 84, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  glow: { position: 'absolute', width: 76, height: 76, borderRadius: 38, backgroundColor: '#FFFFFF' },
  badge: { width: 62, height: 62, borderRadius: 31, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute', backgroundColor: '#FFFFFF' },
});

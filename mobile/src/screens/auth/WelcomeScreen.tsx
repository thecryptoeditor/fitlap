import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button } from '../../components/ui';
import type { RootScreenProps } from '../../navigation/types';

const FEATURES = [
  { icon: 'dumbbell', text: 'Log workouts, sets and personal records' },
  { icon: 'scale-bathroom', text: 'Track your weight towards your target' },
  { icon: 'chart-line', text: 'See your progress in beautiful charts' },
] as const;

export function WelcomeScreen({ navigation }: RootScreenProps<'Welcome'>) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1A0F2E', '#0B0D12', '#0B0D12']} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(255,90,31,0.55)', 'rgba(255,61,84,0)']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 0.6 }} style={StyleSheet.absoluteFill} />

      <View style={[styles.content, { paddingTop: insets.top + 60 }]}>
        <Animated.View entering={FadeInDown.duration(600)} style={styles.logo}>
          <LinearGradient colors={['#FF7A3D', '#FF3D54']} style={styles.logoInner}>
            <MaterialCommunityIcons name="lightning-bolt" size={40} color="#FFFFFF" />
          </LinearGradient>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(120).duration(600)}>
          <AppText variant="largeTitle" color="#FFFFFF" style={styles.title}>
            Train smarter.{'\n'}See real progress.
          </AppText>
          <AppText variant="body" color="rgba(255,255,255,0.7)" style={styles.subtitle}>
            Your personal fitness companion for workouts, weight and goals.
          </AppText>
        </Animated.View>

        <View style={styles.features}>
          {FEATURES.map((f, i) => (
            <Animated.View key={f.text} entering={FadeInDown.delay(250 + i * 100).duration(500)} style={styles.feature}>
              <View style={styles.featureIcon}>
                <MaterialCommunityIcons name={f.icon} size={20} color="#FF7A3D" />
              </View>
              <AppText variant="callout" color="rgba(255,255,255,0.9)" style={styles.flex}>
                {f.text}
              </AppText>
            </Animated.View>
          ))}
        </View>
      </View>

      <Animated.View entering={FadeInUp.delay(400).duration(600)} style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
        <Button title="Get started" onPress={() => navigation.navigate('Register')} />
        <Button title="I already have an account" variant="ghost" onPress={() => navigation.navigate('Login')} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D12' },
  content: { flex: 1, paddingHorizontal: 24, gap: 28 },
  logo: { width: 76, height: 76, borderRadius: 24, overflow: 'hidden' },
  logoInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 38, lineHeight: 44 },
  subtitle: { marginTop: 12 },
  features: { gap: 14, marginTop: 8 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,122,61,0.15)', alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  actions: { paddingHorizontal: 24, gap: 8 },
});

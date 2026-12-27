import { createNativeBottomTabNavigator, type NativeBottomTabIcon } from '@react-navigation/bottom-tabs/unstable';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { ExerciseLibraryScreen } from '../screens/exercises/ExerciseLibraryScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { ProgressScreen } from '../screens/progress/ProgressScreen';
import { WorkoutScreen } from '../screens/workout/WorkoutScreen';
import { useTheme } from '../theme/ThemeProvider';
import type { TabParamList } from './types';

const Tab = createNativeBottomTabNavigator<TabParamList>();

/** SF Symbols for each tab: [selected, unselected]. */
const ICONS: Record<keyof TabParamList, [NativeBottomTabIcon, NativeBottomTabIcon]> = {
  HomeTab: [
    { type: 'sfSymbol', name: 'house.fill' },
    { type: 'sfSymbol', name: 'house' },
  ],
  ExercisesTab: [
    { type: 'sfSymbol', name: 'dumbbell.fill' },
    { type: 'sfSymbol', name: 'dumbbell' },
  ],
  WorkoutTab: [
    { type: 'sfSymbol', name: 'figure.strengthtraining.traditional' },
    { type: 'sfSymbol', name: 'figure.strengthtraining.traditional' },
  ],
  ProgressTab: [
    { type: 'sfSymbol', name: 'chart.bar.fill' },
    { type: 'sfSymbol', name: 'chart.bar' },
  ],
  ProfileTab: [
    { type: 'sfSymbol', name: 'person.crop.circle.fill' },
    { type: 'sfSymbol', name: 'person.crop.circle' },
  ],
};

/**
 * Uses the system tab bar (UITabBarController). On iOS 26 that's the floating Liquid Glass bar,
 * and the classic translucent bar on older iOS versions. Screens hide it while scrolling down.
 */
export function MainTabs() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarIcon: ({ focused }) => ICONS[route.name][focused ? 0 : 1],
        // We hide the bar ourselves on scroll (useHideTabBarOnScroll) instead of letting iOS 26 shrink it.
        tabBarMinimizeBehavior: 'none',
        tabBarVisibilityAnimationEnabled: true,
        // Our screens already pad for the safe area and the tab bar themselves.
        overrideScrollViewContentInsetAdjustmentBehavior: false,
      })}
      screenListeners={{ tabPress: () => void Haptics.selectionAsync() }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="ExercisesTab" component={ExerciseLibraryScreen} options={{ title: 'Exercises' }} />
      <Tab.Screen name="WorkoutTab" component={WorkoutScreen} options={{ title: 'Workout' }} />
      <Tab.Screen name="ProgressTab" component={ProgressScreen} options={{ title: 'Progress' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

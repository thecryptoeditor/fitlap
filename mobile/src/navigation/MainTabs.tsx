import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import * as Haptics from 'expo-haptics';
import React, { Suspense, use } from 'react';
import { ExerciseLibraryScreen } from '../screens/exercises/ExerciseLibraryScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { ProgressScreen } from '../screens/progress/ProgressScreen';
import { WorkoutScreen } from '../screens/workout/WorkoutScreen';
import { useTheme } from '../theme/ThemeProvider';
import { TAB_LABEL_SIZE, tabIconsPromise } from './tabIcons';
import type { TabParamList } from './types';

const Tab = createNativeBottomTabNavigator<TabParamList>();

/**
 * Uses the system tab bar (UITabBarController): Liquid Glass on iOS 26, the classic bar before that.
 * Screens hide it while scrolling down (see useHideTabBarOnScroll).
 */
export function MainTabs() {
  // Wait for the tab icons (rendered once at startup, usually done long before sign-in).
  return (
    <Suspense fallback={null}>
      <Tabs />
    </Suspense>
  );
}

function Tabs() {
  const { colors } = useTheme();
  const icons = use(tabIconsPromise);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarIcon: ({ focused }) => icons[route.name][focused ? 0 : 1],
        tabBarLabelStyle: { fontSize: TAB_LABEL_SIZE, fontWeight: '600' },
        // We hide the bar ourselves on scroll instead of letting iOS 26 shrink it.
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

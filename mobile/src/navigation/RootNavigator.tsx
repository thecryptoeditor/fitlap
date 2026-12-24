import { DarkTheme, DefaultTheme, NavigationContainer, type Theme as NavTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useMemo } from 'react';
import { ErrorState, LoadingState, Screen } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useMe } from '../hooks/useProfile';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { ResetPasswordScreen } from '../screens/auth/ResetPasswordScreen';
import { WelcomeScreen } from '../screens/auth/WelcomeScreen';
import { ExerciseDetailScreen } from '../screens/exercises/ExerciseDetailScreen';
import { ExerciseFiltersScreen } from '../screens/exercises/ExerciseFiltersScreen';
import { OnboardingScreen } from '../screens/onboarding/OnboardingScreen';
import { ChangePasswordScreen } from '../screens/profile/ChangePasswordScreen';
import { DeleteAccountScreen } from '../screens/profile/DeleteAccountScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { PreferencesScreen } from '../screens/profile/PreferencesScreen';
import { CalendarScreen } from '../screens/progress/CalendarScreen';
import { ExerciseProgressScreen } from '../screens/progress/ExerciseProgressScreen';
import { GoalEditorScreen } from '../screens/progress/GoalEditorScreen';
import { RecordHistoryScreen } from '../screens/progress/RecordHistoryScreen';
import { WeightEntryScreen } from '../screens/progress/WeightEntryScreen';
import { WeightHistoryScreen } from '../screens/progress/WeightHistoryScreen';
import { ExercisePickerScreen } from '../screens/workout/ExercisePickerScreen';
import { SessionDetailScreen } from '../screens/workout/SessionDetailScreen';
import { SessionScreen } from '../screens/workout/SessionScreen';
import { WorkoutEditorScreen } from '../screens/workout/WorkoutEditorScreen';
import { WorkoutHistoryScreen } from '../screens/workout/WorkoutHistoryScreen';
import { useTheme, useThemeReady } from '../theme/ThemeProvider';
import { MainTabs } from './MainTabs';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Picks the auth flow, onboarding, or the main app based on session + profile state. */
export function RootNavigator() {
  const theme = useTheme();
  const { status } = useAuth();
  const me = useMe(status === 'signedIn');
  const themeReady = useThemeReady();
  const booting = !themeReady || status === 'loading' || (status === 'signedIn' && me.isLoading);

  // The native splash stays up (see App.tsx) until the theme and session are restored.
  useEffect(() => {
    if (!booting) void SplashScreen.hideAsync().catch(() => undefined);
  }, [booting]);

  const navTheme = useMemo<NavTheme>(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: theme.colors.primary, background: theme.colors.background, card: theme.colors.background, text: theme.colors.text, border: theme.colors.border },
    };
  }, [theme]);

  if (booting) return <LoadingState />;
  if (status === 'signedIn' && !me.data) {
    return (
      <Screen>
        <ErrorState error={me.error} onRetry={me.refetch} />
      </Screen>
    );
  }

  const headerOptions = {
    headerShadowVisible: false,
    headerStyle: { backgroundColor: theme.colors.background },
    headerTintColor: theme.colors.primary,
    headerTitleStyle: { color: theme.colors.text },
    headerBackButtonDisplayMode: 'minimal' as const,
    contentStyle: { backgroundColor: theme.colors.background },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={headerOptions}>
        {status === 'signedOut' ? (
          <Stack.Group>
            <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Login" component={LoginScreen} options={{ title: '' }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: '' }} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: '' }} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} options={{ title: '' }} />
          </Stack.Group>
        ) : !me.data?.onboardingCompleted ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
        ) : (
          <Stack.Group>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} options={({ route }) => ({ title: route.params.name ?? 'Exercise' })} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
            <Stack.Screen name="Preferences" component={PreferencesScreen} options={{ title: 'Units & Goals' }} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: 'Change Password' }} />
            <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} options={{ title: 'Delete Account' }} />
            <Stack.Screen name="ExerciseFilters" component={ExerciseFiltersScreen} options={{ presentation: 'modal', title: 'Filter & Sort' }} />
            <Stack.Screen name="WorkoutEditor" component={WorkoutEditorScreen} options={({ route }) => ({ title: route.params?.id ? 'Edit Workout' : 'New Workout' })} />
            <Stack.Screen name="ExercisePicker" component={ExercisePickerScreen} options={({ route }) => ({ presentation: 'modal', title: route.params.single ? 'Choose Exercise' : 'Add Exercises' })} />
            <Stack.Screen name="Session" component={SessionScreen} options={{ title: 'Workout', gestureEnabled: false }} />
            <Stack.Screen name="SessionDetail" component={SessionDetailScreen} options={{ title: 'Workout' }} />
            <Stack.Screen name="WorkoutHistory" component={WorkoutHistoryScreen} options={{ title: 'History' }} />
            <Stack.Screen name="WeightEntry" component={WeightEntryScreen} options={({ route }) => ({ presentation: 'modal', title: route.params?.id ? 'Edit Weight' : 'Log Weight' })} />
            <Stack.Screen name="WeightHistory" component={WeightHistoryScreen} options={{ title: 'Weight History' }} />
            <Stack.Screen name="ExerciseProgress" component={ExerciseProgressScreen} options={({ route }) => ({ title: route.params.name ?? 'Progress' })} />
            <Stack.Screen name="RecordHistory" component={RecordHistoryScreen} options={{ title: 'Achievements' }} />
            <Stack.Screen name="GoalEditor" component={GoalEditorScreen} options={({ route }) => ({ presentation: 'modal', title: route.params?.id ? 'Edit Goal' : 'New Goal' })} />
            <Stack.Screen name="Calendar" component={CalendarScreen} options={{ title: 'Calendar' }} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

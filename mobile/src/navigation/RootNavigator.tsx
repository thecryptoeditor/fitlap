import { DarkTheme, DefaultTheme, NavigationContainer, type Theme as NavTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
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
import { useTheme } from '../theme/ThemeProvider';
import { MainTabs } from './MainTabs';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/** Picks the auth flow, onboarding, or the main app based on session + profile state. */
export function RootNavigator() {
  const theme = useTheme();
  const { status } = useAuth();
  const me = useMe(status === 'signedIn');

  const navTheme = useMemo<NavTheme>(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: theme.colors.primary, background: theme.colors.background, card: theme.colors.background, text: theme.colors.text, border: theme.colors.border },
    };
  }, [theme]);

  if (status === 'loading' || (status === 'signedIn' && me.isLoading)) return <LoadingState />;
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
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

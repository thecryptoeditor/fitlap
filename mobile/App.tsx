import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/components/ui/ErrorBoundary';
import { OfflineBanner } from './src/components/ui/OfflineBanner';
import { ToastProvider } from './src/components/ui';
import { AuthProvider } from './src/context/AuthContext';
import { ExerciseFiltersProvider } from './src/context/ExerciseFiltersContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { setupAppLifecycle } from './src/services/appLifecycle';
import { ApiError } from './src/services/api/client';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';

// Keep the native splash up until the saved theme and session are restored (RootNavigator hides it).
void SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ duration: 250, fade: true });
setupAppLifecycle();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Always attempt the request: offline it fails with a clear message, and screens keep any cached data.
      // onlineManager (appLifecycle) still refetches everything when the connection comes back.
      networkMode: 'always',
      // Don't retry auth/validation errors; retry transient failures twice.
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
    // Saves fail fast with "Cannot reach the server" rather than waiting silently while offline.
    mutations: { networkMode: 'always' },
  },
});

function ThemedApp() {
  const { dark } = useTheme();
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ErrorBoundary onReset={() => queryClient.resetQueries()}>
        <ToastProvider>
          <AuthProvider>
            <ExerciseFiltersProvider>
              <RootNavigator />
            </ExerciseFiltersProvider>
          </AuthProvider>
          <OfflineBanner />
        </ToastProvider>
      </ErrorBoundary>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <ThemedApp />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

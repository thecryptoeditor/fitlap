import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from './src/components/ui';
import { AuthProvider } from './src/context/AuthContext';
import { ExerciseFiltersProvider } from './src/context/ExerciseFiltersContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ApiError } from './src/services/api/client';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't retry auth/validation errors; retry transient failures twice.
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
});

function ThemedApp() {
  const { dark } = useTheme();
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ToastProvider>
        <AuthProvider>
          <ExerciseFiltersProvider>
            <RootNavigator />
          </ExerciseFiltersProvider>
        </AuthProvider>
      </ToastProvider>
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

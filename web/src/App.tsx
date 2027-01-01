import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router';
import { ApiError } from './api/client';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { AppShell } from './components/AppShell';
import { ToastProvider } from './components/Toast';
import { ErrorState, Loading } from './components/ui';
import { useMe } from './hooks/useProfile';
import { ThemeProvider } from './theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      refetchOnWindowFocus: true,
    },
  },
});

/** Pages load on demand, so the landing page doesn't ship the whole app. */
const page =
  <M, K extends keyof M>(load: () => Promise<M>, name: K) =>
  async () => ({ Component: (await load())[name] as React.ComponentType });

/** Signed-in area: waits for the profile, and sends new accounts through onboarding first. */
function RequireAuth() {
  const { status } = useAuth();
  const me = useMe(status === 'signedIn');
  if (status === 'loading') return <Loading />;
  if (status === 'signedOut') return <Navigate to="/login" replace />;
  if (me.isLoading) return <Loading />;
  if (!me.data)
    return (
      <div className="page">
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      </div>
    );
  return <Outlet />;
}

function Onboarded() {
  const { data } = useMe();
  if (data && !data.onboardingCompleted) return <Navigate to="/app/welcome" replace />;
  return <AppShell />;
}

function PublicOnly() {
  const { status } = useAuth();
  if (status === 'loading') return <Loading />;
  if (status === 'signedIn') return <Navigate to="/app" replace />;
  return <Outlet />;
}

const router = createBrowserRouter([
  { path: '/', lazy: page(() => import('./pages/Landing'), 'Landing') },
  {
    element: <PublicOnly />,
    children: [
      { path: '/login', lazy: page(() => import('./pages/auth/Auth'), 'Login') },
      { path: '/register', lazy: page(() => import('./pages/auth/Auth'), 'Register') },
      { path: '/forgot', lazy: page(() => import('./pages/auth/Auth'), 'Forgot') },
      { path: '/reset', lazy: page(() => import('./pages/auth/Auth'), 'Reset') },
    ],
  },
  {
    path: '/app',
    element: <RequireAuth />,
    children: [
      { path: 'welcome', lazy: page(() => import('./pages/Onboarding'), 'Onboarding') },
      {
        element: <Onboarded />,
        children: [
          { index: true, lazy: page(() => import('./pages/Dashboard'), 'Dashboard') },
          { path: 'train', lazy: page(() => import('./pages/train/Train'), 'Train') },
          { path: 'train/plans/new', lazy: page(() => import('./pages/train/PlanEditor'), 'PlanEditor') },
          { path: 'train/plans/:id', lazy: page(() => import('./pages/train/PlanEditor'), 'PlanEditor') },
          { path: 'session/log', lazy: page(() => import('./pages/train/Session'), 'Session') },
          { path: 'session/:id', lazy: page(() => import('./pages/train/Session'), 'Session') },
          { path: 'history', lazy: page(() => import('./pages/train/History'), 'History') },
          { path: 'history/:id', lazy: page(() => import('./pages/train/SessionDetail'), 'SessionDetail') },
          { path: 'library', lazy: page(() => import('./pages/library/Library'), 'Library') },
          { path: 'library/:id', lazy: page(() => import('./pages/library/ExerciseDetail'), 'ExerciseDetail') },
          { path: 'progress', lazy: page(() => import('./pages/progress/Progress'), 'Progress') },
          { path: 'progress/exercise/:id', lazy: page(() => import('./pages/progress/ExerciseProgress'), 'ExerciseProgress') },
          { path: 'calendar', lazy: page(() => import('./pages/Calendar'), 'Calendar') },
          { path: 'profile', lazy: page(() => import('./pages/Profile'), 'Profile') },
          { path: '*', element: <Navigate to="/app" replace /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

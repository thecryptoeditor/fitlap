import { focusManager, onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState, type AppStateStatus } from 'react-native';

const isOnline = (s: Network.NetworkState) => s.isConnected !== false && s.isInternetReachable !== false;

/**
 * Connects TanStack Query to iOS app state and connectivity:
 * - data refreshes when the app returns to the foreground (stale queries only), and
 * - queries refetch automatically when the connection comes back.
 * Call once at startup, outside React.
 */
export function setupAppLifecycle() {
  focusManager.setEventListener((setFocused) => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => setFocused(state === 'active'));
    return () => sub.remove();
  });

  onlineManager.setEventListener((setOnline) => {
    void Network.getNetworkStateAsync()
      .then((s) => setOnline(isOnline(s)))
      .catch(() => undefined);
    const sub = Network.addNetworkStateListener((s) => setOnline(isOnline(s)));
    return () => sub.remove();
  });
}

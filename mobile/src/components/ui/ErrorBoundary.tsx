import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { Button } from './Button';

interface Props {
  children: React.ReactNode;
  /** Called when the user taps "Try again", before the tree re-mounts (e.g. to clear cached queries). */
  onReset?: () => void;
}

interface State {
  error: Error | null;
}

/**
 * Catches render errors anywhere below it, so a bug in one screen shows a recoverable
 * fallback instead of a blank white app.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Hook a crash reporter (e.g. Sentry) in here for production builds.
    if (__DEV__) console.error('Render error caught by ErrorBoundary', error, info.componentStack);
  }

  reset = () => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) return <CrashFallback error={this.state.error} onReset={this.reset} />;
    return this.props.children;
  }
}

function CrashFallback({ error, onReset }: { error: Error; onReset: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]} accessibilityRole="alert">
      <View style={[styles.icon, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="bug-outline" size={30} color={colors.danger} />
      </View>
      <AppText variant="title2" align="center">
        Something broke
      </AppText>
      <AppText variant="subhead" color="textSecondary" align="center" style={styles.message}>
        PulseFit hit an unexpected problem. Your saved workouts and data are safe on the server.
      </AppText>
      {__DEV__ && (
        <AppText variant="footnote" color="danger" align="center" style={styles.message}>
          {error.message}
        </AppText>
      )}
      <Button title="Try again" icon="refresh" onPress={onReset} fullWidth={false} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  icon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  message: { marginTop: 8, maxWidth: 320 },
  button: { marginTop: 24 },
});

import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Screen, TextField, useToast } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { userApi } from '../../services/api';
import { errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';

export function DeleteAccountScreen() {
  const { colors } = useTheme();
  const { clearSession } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const run = async () => {
    setSubmitting(true);
    try {
      await userApi.deleteAccount(password);
      await clearSession();
      toast('Your account has been deleted', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
      setSubmitting(false);
    }
  };

  const confirm = () =>
    Alert.alert('Delete account permanently?', 'All your workouts, weight history, goals and records will be erased. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void run() },
    ]);

  return (
    <Screen underHeader keyboard>
      <Card style={[styles.warn, { backgroundColor: colors.dangerSoft }]}>
        <Ionicons name="warning-outline" size={28} color={colors.danger} />
        <AppText variant="headline">This permanently deletes your account</AppText>
        <AppText variant="subhead" color="textSecondary">
          Your profile, workouts, weight records, goals, favourites and personal records will be removed from our servers.
        </AppText>
      </Card>
      <View style={styles.form}>
        <TextField label="Confirm with your password" secureToggle value={password} onChangeText={setPassword} textContentType="password" />
        <Button title="Delete my account" variant="danger" onPress={confirm} disabled={!password} loading={submitting} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  warn: { gap: 8 },
  form: { gap: 16 },
});

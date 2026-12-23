import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Screen, TextField, useToast } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import type { RootScreenProps } from '../../navigation/types';
import { authApi } from '../../services/api';
import { errorMessage } from '../../services/api/client';
import { validators } from '../../utils/validation';

export function ResetPasswordScreen({ navigation, route }: RootScreenProps<'ResetPassword'>) {
  const toast = useToast();
  const { email, devCode } = route.params;
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm(
    { code: '', password: '', confirm: '' },
    {
      code: (v) => (/^\d{6}$/.test(v) ? null : 'Enter the 6-digit code'),
      password: validators.password,
      confirm: (v, all) => (v === all.password ? null : 'Passwords do not match'),
    },
  );

  const submit = async () => {
    setFormError(null);
    if (!form.validate()) return;
    setSubmitting(true);
    try {
      await authApi.resetPassword({ email, code: form.values.code, newPassword: form.values.password });
      toast('Password updated. Please log in.');
      navigation.popToTop();
      navigation.navigate('Login');
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen underHeader keyboard title="Enter code" subtitle={`If an account exists for ${email}, we sent a 6-digit code. It expires in 15 minutes.`}>
      {devCode && (
        <Card style={styles.dev}>
          <AppText variant="footnote" color="textSecondary">
            Development mode — no email provider is configured. Your code is:
          </AppText>
          <AppText variant="title2" weight="800" style={styles.devCode} selectable>
            {devCode}
          </AppText>
        </Card>
      )}
      <View style={styles.form}>
        <TextField
          label="Reset code"
          icon="key-outline"
          value={form.values.code}
          onChangeText={(t) => form.set('code', t.replace(/\D/g, '').slice(0, 6))}
          error={form.errors.code}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          placeholder="123456"
          maxLength={6}
        />
        <TextField
          label="New password"
          icon="lock-closed-outline"
          value={form.values.password}
          onChangeText={(t) => form.set('password', t)}
          error={form.errors.password}
          secureToggle
          textContentType="newPassword"
          placeholder="New password"
        />
        <TextField
          label="Confirm password"
          icon="lock-closed-outline"
          value={form.values.confirm}
          onChangeText={(t) => form.set('confirm', t)}
          error={form.errors.confirm}
          secureToggle
          textContentType="newPassword"
          placeholder="Repeat new password"
          onSubmitEditing={submit}
        />
        {formError && (
          <AppText variant="subhead" color="danger" align="center">
            {formError}
          </AppText>
        )}
        <Button title="Update password" onPress={submit} loading={submitting} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  dev: { gap: 4 },
  devCode: { letterSpacing: 6 },
});

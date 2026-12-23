import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Screen, TextField } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import type { RootScreenProps } from '../../navigation/types';
import { authApi } from '../../services/api';
import { errorMessage } from '../../services/api/client';
import { validators } from '../../utils/validation';

export function ForgotPasswordScreen({ navigation, route }: RootScreenProps<'ForgotPassword'>) {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm({ email: route.params?.email ?? '' }, { email: validators.email });

  const submit = async () => {
    setFormError(null);
    if (!form.validate()) return;
    setSubmitting(true);
    try {
      const email = form.values.email.trim().toLowerCase();
      const res = await authApi.forgotPassword(email);
      navigation.navigate('ResetPassword', { email, devCode: res.devResetCode });
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen underHeader keyboard title="Reset password" subtitle="Enter your email and we'll send you a 6-digit code to reset your password.">
      <View style={styles.form}>
        <TextField
          label="Email"
          icon="mail-outline"
          value={form.values.email}
          onChangeText={(t) => form.set('email', t)}
          error={form.errors.email}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={submit}
          autoFocus
          placeholder="you@example.com"
        />
        {formError && (
          <AppText variant="subhead" color="danger" align="center">
            {formError}
          </AppText>
        )}
        <Button title="Send reset code" onPress={submit} loading={submitting} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ form: { gap: 16 } });

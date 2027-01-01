import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, LogoBadge, Screen, TextField, type TextInputHandle } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useForm } from '../../hooks/useForm';
import type { RootScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { validators } from '../../utils/validation';

export function LoginScreen({ navigation }: RootScreenProps<'Login'>) {
  const { signIn } = useAuth();
  const passwordRef = useRef<TextInputHandle>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm(
    { email: '', password: '' },
    { email: validators.email, password: (v) => (v ? null : 'Password is required') },
  );

  const submit = async () => {
    setFormError(null);
    if (!form.validate()) return;
    setSubmitting(true);
    try {
      await signIn(form.values.email.trim(), form.values.password);
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen underHeader keyboard leading={<LogoBadge />} title="Welcome back" subtitle="Log in to continue your progress.">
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
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          placeholder="you@example.com"
        />
        <TextField
          ref={passwordRef}
          label="Password"
          icon="lock-closed-outline"
          value={form.values.password}
          onChangeText={(t) => form.set('password', t)}
          error={form.errors.password}
          secureToggle
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          placeholder="Your password"
        />
        <Pressable onPress={() => navigation.navigate('ForgotPassword', { email: form.values.email })} hitSlop={8} style={styles.forgot}>
          <AppText variant="subhead" weight="600" color="primary">
            Forgot password?
          </AppText>
        </Pressable>
        {formError && (
          <AppText variant="subhead" color="danger" align="center" accessibilityRole="alert">
            {formError}
          </AppText>
        )}
        <Button title="Log in" onPress={submit} loading={submitting} />
        <Pressable onPress={() => navigation.replace('Register')} style={styles.switch}>
          <AppText variant="subhead" color="textSecondary">
            New here?{' '}
            <AppText variant="subhead" weight="700" color="primary">
              Create an account
            </AppText>
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  forgot: { alignSelf: 'flex-end' },
  switch: { alignSelf: 'center', paddingVertical: 8 },
});

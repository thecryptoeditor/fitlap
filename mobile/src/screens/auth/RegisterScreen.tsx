import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, LogoBadge, ProgressBar, Screen, TextField, type TextInputHandle } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useForm } from '../../hooks/useForm';
import type { RootScreenProps } from '../../navigation/types';
import { ApiError, errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import { passwordStrength, validators } from '../../utils/validation';

const STRENGTH = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

export function RegisterScreen({ navigation }: RootScreenProps<'Register'>) {
  const { colors } = useTheme();
  const { signUp } = useAuth();
  const emailRef = useRef<TextInputHandle>(null);
  const passwordRef = useRef<TextInputHandle>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm(
    { name: '', email: '', password: '' },
    { name: validators.required('Name'), email: validators.email, password: validators.password },
  );
  const strength = passwordStrength(form.values.password);
  const strengthColor = [colors.danger, colors.danger, colors.warning, colors.success, colors.success][strength];

  const submit = async () => {
    setFormError(null);
    if (!form.validate()) return;
    setSubmitting(true);
    try {
      await signUp(form.values.name.trim(), form.values.email.trim(), form.values.password);
    } catch (e) {
      if (e instanceof ApiError) form.setServerErrors(e.details);
      setFormError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen underHeader keyboard leading={<LogoBadge />} title="Create account" subtitle="Start tracking your fitness journey today.">
      <View style={styles.form}>
        <TextField
          label="Name"
          icon="person-outline"
          value={form.values.name}
          onChangeText={(t) => form.set('name', t)}
          error={form.errors.name}
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
          placeholder="Your name"
        />
        <TextField
          ref={emailRef}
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
          hint="At least 8 characters with a letter and a number"
          secureToggle
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={submit}
          placeholder="Create a password"
        />
        {form.values.password.length > 0 && (
          <View style={styles.strength}>
            <View style={styles.flex}>
              <ProgressBar progress={(strength / 4) * 100} color={strengthColor} height={6} />
            </View>
            <AppText variant="caption" color={strengthColor}>
              {STRENGTH[strength]}
            </AppText>
          </View>
        )}
        {formError && (
          <AppText variant="subhead" color="danger" align="center" accessibilityRole="alert">
            {formError}
          </AppText>
        )}
        <Button title="Create account" onPress={submit} loading={submitting} />
        <Pressable onPress={() => navigation.replace('Login')} style={styles.switch}>
          <AppText variant="subhead" color="textSecondary">
            Already have an account?{' '}
            <AppText variant="subhead" weight="700" color="primary">
              Log in
            </AppText>
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  strength: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: -6 },
  flex: { flex: 1 },
  switch: { alignSelf: 'center', paddingVertical: 8 },
});

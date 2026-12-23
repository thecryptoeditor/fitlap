import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Screen, TextField, useToast } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import type { RootScreenProps } from '../../navigation/types';
import { authApi } from '../../services/api';
import { errorMessage } from '../../services/api/client';
import { validators } from '../../utils/validation';

export function ChangePasswordScreen({ navigation }: RootScreenProps<'ChangePassword'>) {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const form = useForm(
    { current: '', next: '', confirm: '' },
    {
      current: (v) => (v ? null : 'Enter your current password'),
      next: validators.password,
      confirm: (v, all) => (v === all.next ? null : 'Passwords do not match'),
    },
  );

  const submit = async () => {
    if (!form.validate()) return;
    setSubmitting(true);
    try {
      await authApi.changePassword({ currentPassword: form.values.current, newPassword: form.values.next });
      toast('Password changed');
      navigation.goBack();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen underHeader keyboard>
      <View style={styles.form}>
        <TextField label="Current password" secureToggle value={form.values.current} onChangeText={(t) => form.set('current', t)} error={form.errors.current} textContentType="password" />
        <TextField label="New password" secureToggle value={form.values.next} onChangeText={(t) => form.set('next', t)} error={form.errors.next} textContentType="newPassword" hint="At least 8 characters with a letter and a number" />
        <TextField label="Confirm new password" secureToggle value={form.values.confirm} onChangeText={(t) => form.set('confirm', t)} error={form.errors.confirm} textContentType="newPassword" onSubmitEditing={submit} />
        <Button title="Update password" onPress={submit} loading={submitting} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ form: { gap: 16 } });

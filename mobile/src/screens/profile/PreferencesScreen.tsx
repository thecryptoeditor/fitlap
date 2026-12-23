import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AccentPicker, AppText, Button, Card, Chip, Screen, SegmentedControl, useToast } from '../../components/ui';
import { useUpdateProfile, useUser } from '../../hooks/useProfile';
import type { RootScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { useThemeContext } from '../../theme/ThemeProvider';
import type { UserPreferences } from '../../types/api';
import { formatClock } from '../../utils/format';

const MINUTES = [15, 20, 30, 45, 60, 90];
const RESTS = [30, 60, 90, 120, 180];

export function PreferencesScreen({ navigation }: RootScreenProps<'Preferences'>) {
  const user = useUser();
  const { preference, setPreference } = useThemeContext();
  const update = useUpdateProfile();
  const toast = useToast();
  const [prefs, setPrefs] = useState<UserPreferences>(user.preferences);
  const set = <K extends keyof UserPreferences>(k: K, v: UserPreferences[K]) => setPrefs((p) => ({ ...p, [k]: v }));

  const save = async () => {
    try {
      await update.mutateAsync({ preferences: prefs });
      toast('Preferences saved');
      navigation.goBack();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <Screen underHeader footer={<Button title="Save" onPress={save} loading={update.isPending} />}>
      <Card style={styles.card}>
        <AppText variant="headline">Appearance</AppText>
        <AppText variant="footnote" color="textSecondary">
          Applies immediately on this device.
        </AppText>
        <SegmentedControl
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
          value={preference}
          onChange={setPreference}
        />
        <AppText variant="footnote" weight="600" color="textSecondary" style={styles.subLabel}>
          Accent colour
        </AppText>
        <AccentPicker />
      </Card>

      <Card style={styles.card}>
        <AppText variant="headline">Weight unit</AppText>
        <SegmentedControl
          options={[
            { value: 'kg', label: 'Kilograms (kg)' },
            { value: 'lbs', label: 'Pounds (lbs)' },
          ]}
          value={prefs.unit}
          onChange={(v) => set('unit', v)}
        />
      </Card>

      <Card style={styles.card}>
        <AppText variant="headline">Weekly workout goal</AppText>
        <View style={styles.wrap}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <Chip key={n} label={`${n} / week`} selected={prefs.weeklyWorkoutGoal === n} onPress={() => set('weeklyWorkoutGoal', n)} />
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <AppText variant="headline">Daily active minutes goal</AppText>
        <View style={styles.wrap}>
          {MINUTES.map((n) => (
            <Chip key={n} label={`${n} min`} selected={prefs.dailyActivityGoalMinutes === n} onPress={() => set('dailyActivityGoalMinutes', n)} />
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <AppText variant="headline">Default rest timer</AppText>
        <View style={styles.wrap}>
          {RESTS.map((n) => (
            <Chip key={n} label={formatClock(n)} selected={prefs.defaultRestSeconds === n} onPress={() => set('defaultRestSeconds', n)} />
          ))}
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  subLabel: { marginTop: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

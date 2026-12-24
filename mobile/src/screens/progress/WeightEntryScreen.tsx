import React, { useLayoutEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText, Button, Card, DateField, ErrorState, LoadingState, Screen, SegmentedControl, TextField, useToast, type TextInputHandle } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useDeleteWeight, useSaveWeight, useWeightRecord } from '../../hooks/useWeights';
import type { RootScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { useTheme } from '../../theme/ThemeProvider';
import type { WeightRecord, WeightUnit } from '../../types/api';
import { kgToUnit, parseDecimal, round, unitToKg } from '../../utils/format';

const LIMITS: Record<WeightUnit, [number, number]> = { kg: [20, 500], lbs: [44, 1100] };

/** Add a new weigh-in or edit / delete an existing one. */
export function WeightEntryScreen(props: RootScreenProps<'WeightEntry'>) {
  const id = props.route.params?.id;
  const record = useWeightRecord(id);
  if (id && record.isLoading) return <LoadingState />;
  if (id && (record.error || !record.data)) {
    return (
      <Screen underHeader>
        <ErrorState error={record.error} onRetry={record.refetch} />
      </Screen>
    );
  }
  return <WeightForm {...props} record={record.data ?? null} />;
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** Keeps the original time when the day is unchanged; today → now; other days → midday (avoids timezone edge cases). */
function resolveRecordedAt(day: Date, original: Date | null): Date {
  if (original && sameDay(day, original)) return original;
  const now = new Date();
  if (sameDay(day, now)) return now;
  const d = new Date(day);
  d.setHours(12, 0, 0, 0);
  return d;
}

function WeightForm({ navigation, record }: RootScreenProps<'WeightEntry'> & { record: WeightRecord | null }) {
  const { colors, radius } = useTheme();
  const toast = useToast();
  const preferred = useUnit();
  const save = useSaveWeight();
  const remove = useDeleteWeight();
  const input = useRef<TextInputHandle>(null);

  const [unit, setUnit] = useState<WeightUnit>(record?.unit ?? preferred);
  const [text, setText] = useState(record ? String(round(kgToUnit(record.weightKg, record.unit), 1)) : '');
  const [day, setDay] = useState(() => (record ? new Date(record.recordedAt) : new Date()));
  const [note, setNote] = useState(record?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityRole="button">
          <AppText variant="body" color="primary">
            Cancel
          </AppText>
        </Pressable>
      ),
    });
  }, [navigation]);

  const switchUnit = (next: WeightUnit) => {
    // Convert what was typed so switching units doesn't change the actual weight.
    const v = parseDecimal(text);
    if (v != null && next !== unit) setText(String(round(kgToUnit(unitToKg(v, unit), next), 1)));
    setUnit(next);
    setError(null);
  };

  const onSave = () => {
    const value = parseDecimal(text);
    const [min, max] = LIMITS[unit];
    if (value == null) return setError('Enter your weight');
    if (value < min || value > max) return setError(`Enter a weight between ${min} and ${max} ${unit}`);
    save.mutate(
      {
        id: record?.id,
        body: { weightKg: round(unitToKg(value, unit), 2), unit, recordedAt: resolveRecordedAt(day, record ? new Date(record.recordedAt) : null).toISOString(), note: note.trim() },
      },
      {
        onSuccess: () => {
          toast(record ? 'Weight updated' : 'Weight logged');
          navigation.goBack();
        },
        onError: (e) => toast(errorMessage(e), 'error'),
      },
    );
  };

  const onDelete = () => {
    if (!record) return;
    Alert.alert('Delete this entry?', 'It will be removed from your weight history and graphs.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          remove.mutate(record.id, {
            onSuccess: () => {
              toast('Entry deleted', 'info');
              navigation.goBack();
            },
            onError: (e) => toast(errorMessage(e), 'error'),
          }),
      },
    ]);
  };

  return (
    <Screen
      underHeader
      keyboard
      footer={
        <View style={styles.footer}>
          <Button title={record ? 'Save changes' : 'Save weight'} icon="checkmark" onPress={onSave} loading={save.isPending} />
          {record && <Button title="Delete entry" variant="ghost" size="md" onPress={onDelete} loading={remove.isPending} />}
        </View>
      }
    >
      <Card style={styles.hero}>
        <Pressable onPress={() => input.current?.focus()} style={styles.valueRow} accessibilityRole="none">
          <TextInput
            ref={input}
            value={text}
            onChangeText={(t) => {
              setText(t.replace(/[^0-9.,]/g, ''));
              setError(null);
            }}
            placeholder="0.0"
            placeholderTextColor={colors.textTertiary}
            keyboardType="decimal-pad"
            autoFocus={!record}
            maxLength={6}
            accessibilityLabel={`Weight in ${unit}`}
            style={[styles.valueInput, { color: colors.text }]}
          />
          <AppText variant="title2" color="textSecondary">
            {unit}
          </AppText>
        </Pressable>
        {error && (
          <AppText variant="footnote" color="danger" align="center">
            {error}
          </AppText>
        )}
        <View style={[styles.unit, { borderRadius: radius.md }]}>
          <SegmentedControl
            value={unit}
            onChange={switchUnit}
            options={[
              { value: 'kg', label: 'Kilograms' },
              { value: 'lbs', label: 'Pounds' },
            ]}
          />
        </View>
      </Card>

      <DateField label="Date" value={day} onChange={setDay} maximumDate={new Date()} />
      <TextField label="Note" placeholder="Optional, e.g. morning, after workout" value={note} onChangeText={setNote} maxLength={300} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  valueInput: { fontSize: 56, fontWeight: '800', minWidth: 120, textAlign: 'center', fontVariant: ['tabular-nums'] },
  unit: { alignSelf: 'stretch' },
  footer: { gap: 4 },
});

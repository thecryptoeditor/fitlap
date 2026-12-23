import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { longDate } from '../../utils/format';
import { AppText } from './AppText';

/** Tappable field that expands the native iOS inline/spinner date picker. */
export function DateField({
  label,
  value,
  onChange,
  maximumDate,
  minimumDate,
  placeholder = 'Select date',
}: {
  label: string;
  value: Date | null;
  onChange: (d: Date) => void;
  maximumDate?: Date;
  minimumDate?: Date;
  placeholder?: string;
}) {
  const { colors, radius, dark } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.wrapper}>
      <AppText variant="footnote" weight="600" color="textSecondary" style={styles.label}>
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? longDate(value) : placeholder}`}
        style={[styles.field, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderColor: open ? colors.primary : 'transparent' }]}
      >
        <Ionicons name="calendar-outline" size={18} color={colors.textTertiary} />
        <AppText variant="body" color={value ? 'text' : 'textTertiary'} style={styles.text}>
          {value ? longDate(value) : placeholder}
        </AppText>
      </Pressable>
      {open && (
        <DateTimePicker
          value={value ?? maximumDate ?? new Date()}
          mode="date"
          display="spinner"
          themeVariant={dark ? 'dark' : 'light'}
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          onChange={(_, d) => d && onChange(d)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { marginLeft: 4 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, minHeight: 52, borderWidth: 1.5 },
  text: { flex: 1 },
});

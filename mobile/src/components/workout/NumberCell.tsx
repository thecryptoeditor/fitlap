import React, { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { parseDecimal } from '../../utils/format';

export interface NumberCellProps {
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  decimals?: boolean;
  accessibilityLabel: string;
  done?: boolean;
  max?: number;
}

const fmt = (v: number | null) => (v == null ? '' : String(Math.round(v * 100) / 100));

/**
 * Compact numeric input used in set rows. Keeps its own text so partial input like "62." survives,
 * and only reports parsed numbers upward.
 */
export function NumberCell({ value, onChange, placeholder = '—', decimals = true, accessibilityLabel, done, max = 100_000 }: NumberCellProps) {
  const { colors, radius } = useTheme();
  const [text, setText] = useState(fmt(value));
  const [lastValue, setLastValue] = useState(value);

  // Follow outside changes (e.g. unit switch, copied sets) without clobbering what is being typed.
  if (value !== lastValue) {
    setLastValue(value);
    if (parseDecimal(text) !== value) setText(fmt(value));
  }

  return (
    <TextInput
      value={text}
      onChangeText={(t) => {
        const cleaned = decimals ? t.replace(/[^0-9.,]/g, '') : t.replace(/[^0-9]/g, '');
        setText(cleaned);
        const n = parseDecimal(cleaned);
        onChange(n == null ? null : Math.min(max, Math.max(0, n)));
      }}
      keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
      placeholder={placeholder}
      placeholderTextColor={colors.textTertiary}
      selectTextOnFocus
      returnKeyType="done"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.input,
        { borderRadius: radius.sm, color: colors.text, backgroundColor: done ? colors.successSoft : colors.surfaceAlt },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: { flex: 1, height: 38, textAlign: 'center', fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});

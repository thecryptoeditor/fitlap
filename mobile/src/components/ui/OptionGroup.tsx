import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { Chip } from './Chip';

interface Option<T extends string> {
  value: T;
  label: string;
}

/** A labelled wrap of chips for single or multi selection. */
export function OptionGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  multiple,
}: {
  label?: string;
  options: Option<T>[];
  value: T | T[] | null;
  onChange: (value: any) => void;
  multiple?: boolean;
}) {
  const selected = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  const toggle = (v: T) => {
    if (!multiple) return onChange(v);
    const arr = Array.isArray(value) ? value : [];
    onChange(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };
  return (
    <View style={styles.group}>
      {label && (
        <AppText variant="footnote" weight="600" color="textSecondary" style={styles.label}>
          {label}
        </AppText>
      )}
      <View style={styles.wrap}>
        {options.map((o) => (
          <Chip key={o.value} label={o.label} selected={selected(o.value)} onPress={() => toggle(o.value)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  label: { marginLeft: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

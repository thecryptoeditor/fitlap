import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Text rendered at the right edge (e.g. a unit like "kg"). */
  suffix?: string;
  secureToggle?: boolean;
}

/** Instance type of the underlying TextInput (for focus()). */
export type TextInputHandle = React.ComponentRef<typeof TextInput>;

export const TextField = forwardRef<TextInputHandle, TextFieldProps>(function TextField(
  { label, error, hint, icon, suffix, secureToggle, secureTextEntry, style, onFocus, onBlur, ...rest },
  ref,
) {
  const { colors, radius, typography } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const borderColor = error ? colors.danger : focused ? colors.primary : 'transparent';

  return (
    <View style={styles.wrapper}>
      {label && (
        <AppText variant="footnote" weight="600" color="textSecondary" style={styles.label}>
          {label}
        </AppText>
      )}
      <View style={[styles.field, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderColor }]}>
        {icon && <Ionicons name={icon} size={18} color={focused ? colors.primary : colors.textTertiary} />}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.primary}
          secureTextEntry={secureToggle ? hidden : secureTextEntry}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          accessibilityLabel={label}
          style={[styles.input, typography.body, { color: colors.text }, style]}
          {...rest}
        />
        {suffix && (
          <AppText variant="subhead" color="textSecondary">
            {suffix}
          </AppText>
        )}
        {secureToggle && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textTertiary} />
          </Pressable>
        )}
      </View>
      {error ? (
        <AppText variant="caption" color="danger" style={styles.helper}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color="textTertiary" style={styles.helper}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { marginLeft: 4 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, minHeight: 52, borderWidth: 1.5 },
  input: { flex: 1, paddingVertical: 12 },
  helper: { marginLeft: 4 },
});

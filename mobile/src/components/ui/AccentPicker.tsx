import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ACCENTS, type AccentName } from '../../theme/colors';
import { useThemeContext } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

/** Row of accent-colour swatches; the selection applies app-wide immediately. */
export function AccentPicker() {
  const { theme, accent, setAccent } = useThemeContext();
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {(Object.keys(ACCENTS) as AccentName[]).map((name) => {
        const a = ACCENTS[name];
        const selected = name === accent;
        return (
          <Pressable
            key={name}
            style={styles.item}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`${a.label} accent colour`}
            onPress={() => {
              if (!selected) void Haptics.selectionAsync();
              setAccent(name);
            }}
          >
            <View style={[styles.ring, { borderColor: selected ? (theme.dark ? a.dark : a.light) : 'transparent' }]}>
              <LinearGradient colors={a.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.swatch}>
                {selected && <Ionicons name="checkmark" size={20} color="#FFFFFF" />}
              </LinearGradient>
            </View>
            <AppText variant="caption" weight={selected ? '700' : '500'} color={selected ? 'text' : 'textSecondary'}>
              {a.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  item: { alignItems: 'center', gap: 6 },
  ring: { padding: 3, borderRadius: 26, borderWidth: 2 },
  swatch: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});

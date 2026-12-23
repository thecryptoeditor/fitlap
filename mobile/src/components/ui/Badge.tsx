import React from 'react';
import { View } from 'react-native';
import type { ColorPalette } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

type Tone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const { colors, radius } = useTheme();
  const fg = tone === 'neutral' ? colors.textSecondary : colors[tone as keyof ColorPalette];
  const bg = tone === 'neutral' ? colors.surfaceAlt : colors[`${tone}Soft` as keyof ColorPalette];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <AppText variant="caption" weight="700" color={fg}>
        {label}
      </AppText>
    </View>
  );
}

export const difficultyTone = (d: string): Tone => (d === 'beginner' ? 'success' : d === 'intermediate' ? 'warning' : 'danger');

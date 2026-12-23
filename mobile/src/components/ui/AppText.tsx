import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import type { ColorPalette } from '../../theme/colors';
import { useTheme } from '../../theme/ThemeProvider';
import type { TypographyVariant } from '../../theme/tokens';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  /** A palette key (e.g. "textSecondary") or a raw colour. */
  color?: keyof ColorPalette | (string & {});
  weight?: TextStyle['fontWeight'];
  align?: TextStyle['textAlign'];
}

export function AppText({ variant = 'body', color = 'text', weight, align, style, ...rest }: AppTextProps) {
  const theme = useTheme();
  const resolved = (theme.colors as unknown as Record<string, string>)[color] ?? color;
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={1.4}
      style={[theme.typography[variant], { color: resolved }, weight ? { fontWeight: weight } : null, align ? { textAlign: align } : null, style]}
    />
  );
}

import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';
import { Card } from './Card';

export interface StatCardProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  value: string;
  unit?: string;
  caption?: string;
  captionTone?: 'success' | 'danger' | 'neutral';
  tint?: string;
  onPress?: () => void;
}

/** Compact metric card used on the dashboard grid. */
export function StatCard({ icon, label, value, unit, caption, captionTone = 'neutral', tint, onPress }: StatCardProps) {
  const { colors } = useTheme();
  const color = tint ?? colors.primary;
  const captionColor = captionTone === 'success' ? 'success' : captionTone === 'danger' ? 'danger' : 'textTertiary';
  return (
    <Card onPress={onPress} style={styles.card} accessibilityLabel={`${label}: ${value} ${unit ?? ''}`}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: `${color}1F` }]}>
          <MaterialCommunityIcons name={icon} size={18} color={color} />
        </View>
        <AppText variant="footnote" weight="600" color="textSecondary" numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
      </View>
      <View style={styles.valueRow}>
        <AppText variant="metricSmall" numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </AppText>
        {unit && (
          <AppText variant="footnote" weight="600" color="textSecondary">
            {unit}
          </AppText>
        )}
      </View>
      {caption && (
        <AppText variant="caption" color={captionColor} numberOfLines={1}>
          {caption}
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: 10, minHeight: 118 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
});

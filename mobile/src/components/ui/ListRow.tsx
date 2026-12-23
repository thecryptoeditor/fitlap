import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

export interface ListRowProps {
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  right?: React.ReactNode;
  showChevron?: boolean;
  isLast?: boolean;
}

/** iOS Settings-style row; group several inside a <ListGroup>. */
export function ListRow({ icon, iconColor, title, subtitle, value, onPress, destructive, right, showChevron = !!onPress, isLast }: ListRowProps) {
  const { colors } = useTheme();
  const tint = destructive ? colors.danger : (iconColor ?? colors.primary);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      {icon && (
        <View style={[styles.icon, { backgroundColor: destructive ? colors.dangerSoft : `${tint}22` }]}>
          <Ionicons name={icon} size={17} color={tint} />
        </View>
      )}
      <View style={[styles.body, !isLast && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={styles.text}>
          <AppText variant="callout" color={destructive ? 'danger' : 'text'}>
            {title}
          </AppText>
          {subtitle && (
            <AppText variant="caption" color="textTertiary">
              {subtitle}
            </AppText>
          )}
        </View>
        {value && (
          <AppText variant="subhead" color="textSecondary" numberOfLines={1} style={styles.value}>
            {value}
          </AppText>
        )}
        {right}
        {showChevron && <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />}
      </View>
    </Pressable>
  );
}

export function ListGroup({ children, title }: { children: React.ReactNode; title?: string }) {
  const { colors, radius } = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.group}>
      {title && (
        <AppText variant="overline" color="textTertiary" style={styles.groupTitle}>
          {title}
        </AppText>
      )}
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' }}>
        {items.map((child, i) => (React.isValidElement<ListRowProps>(child) ? React.cloneElement(child, { isLast: i === items.length - 1 }) : child))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, minHeight: 52 },
  icon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingRight: 14, gap: 8, alignSelf: 'stretch' },
  text: { flex: 1, gap: 2 },
  value: { maxWidth: '50%' },
  group: { gap: 8 },
  groupTitle: { marginLeft: 16 },
});

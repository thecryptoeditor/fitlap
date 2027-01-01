import React from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHideTabBarOnScroll } from '../../hooks/useHideTabBarOnScroll';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

export interface ScreenProps extends Omit<ScrollViewProps, 'refreshControl'> {
  /** Large iOS-style title rendered at the top of the content. */
  title?: string;
  subtitle?: string;
  /** Shown above the title, such as the logo on the sign-in screens. */
  leading?: React.ReactNode;
  headerRight?: React.ReactNode;
  /** Set when the screen sits under a native stack header (no top safe-area padding needed). */
  underHeader?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
  keyboard?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
}

/** Standard screen container: safe areas, background, large title, pull-to-refresh, keyboard avoidance. */
export function Screen({
  title,
  subtitle,
  leading,
  headerRight,
  underHeader,
  refreshing = false,
  onRefresh,
  scroll = true,
  keyboard,
  contentStyle,
  footer,
  children,
  onScroll,
  ...rest
}: ScreenProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarOnScroll = useHideTabBarOnScroll();
  const handleScroll: ScrollViewProps['onScroll'] =
    tabBarOnScroll || onScroll
      ? (e) => {
          tabBarOnScroll?.(e);
          onScroll?.(e);
        }
      : undefined;

  const header = title ? (
    <View style={styles.header}>
      <View style={styles.headerText}>
        {leading ? <View style={styles.leading}>{leading}</View> : null}
        <AppText variant="largeTitle">{title}</AppText>
        {subtitle && (
          <AppText variant="subhead" color="textSecondary">
            {subtitle}
          </AppText>
        )}
      </View>
      {headerRight}
    </View>
  ) : null;

  const padding: ViewStyle = {
    paddingHorizontal: spacing.lg,
    paddingTop: underHeader ? spacing.lg : insets.top + spacing.sm,
    paddingBottom: footer ? spacing.lg : insets.bottom + 100,
    gap: spacing.xl,
  };

  const body = scroll ? (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[padding, contentStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="never"
      onScroll={handleScroll}
      scrollEventThrottle={16}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
      {...rest}
    >
      {header}
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, backgroundColor: colors.background }, padding, contentStyle]}>
      {header}
      {children}
    </View>
  );

  const content = (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {body}
      {footer && <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md, backgroundColor: colors.background, borderTopColor: colors.border }]}>{footer}</View>}
    </View>
  );

  return keyboard ? (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      {content}
    </KeyboardAvoidingView>
  ) : (
    content
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  headerText: { flex: 1, gap: 2 },
  leading: { marginBottom: 14 },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});

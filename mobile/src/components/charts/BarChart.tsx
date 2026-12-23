import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from '../ui/AppText';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export interface Bar {
  key: string;
  label: string;
  value: number;
  /** Visually emphasised (e.g. today). */
  highlight?: boolean;
}

export interface BarChartProps {
  data: Bar[];
  height?: number;
  color?: string;
  formatValue?: (v: number) => string;
  /** Optional dashed reference line (e.g. daily goal). */
  goal?: number;
  emptyMessage?: string;
}

const PAD = { top: 22, bottom: 22 };

function AnimatedBar({ x, width, baseY, barHeight, color, delay, radius }: { x: number; width: number; baseY: number; barHeight: number; color: string; delay: number; radius: number }) {
  const h = useSharedValue(0);
  useEffect(() => {
    h.set(withDelay(delay, withTiming(barHeight, { duration: 600, easing: Easing.out(Easing.cubic) })));
  }, [barHeight, delay, h]);
  const props = useAnimatedProps(() => ({ y: baseY - h.value, height: h.value }));
  return <AnimatedRect x={x} width={width} rx={radius} fill={color} animatedProps={props} />;
}

/** Animated bar chart; tap a bar to see its value. Zero bars render as subtle stubs. */
export function BarChart({ data, height = 160, color, formatValue = (v) => String(v), goal, emptyMessage }: BarChartProps) {
  const { colors } = useTheme();
  const fill = color ?? colors.primary;
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const max = useMemo(() => Math.max(1, goal ?? 0, ...data.map((d) => d.value)), [data, goal]);
  const allZero = data.every((d) => d.value === 0);
  const innerH = height - PAD.top - PAD.bottom;
  const slot = width / Math.max(1, data.length);
  const barW = Math.min(28, slot * 0.55);
  const baseY = PAD.top + innerH;
  const y = (v: number) => baseY - (v / max) * innerH;

  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {goal != null && goal > 0 && <Line x1={0} x2={width} y1={y(goal)} y2={y(goal)} stroke={colors.success} strokeWidth={1.5} strokeDasharray="4 4" />}
          {data.map((d, i) => {
            const x = i * slot + (slot - barW) / 2;
            const isSel = selected === d.key;
            const barColor = d.value === 0 ? colors.surfaceAlt : isSel || d.highlight ? fill : `${fill}99`;
            const barH = d.value === 0 ? 4 : Math.max(6, (d.value / max) * innerH);
            return (
              <React.Fragment key={d.key}>
                <AnimatedBar x={x} width={barW} baseY={baseY} barHeight={barH} color={barColor} delay={i * 40} radius={Math.min(8, barW / 2)} />
                <SvgText x={x + barW / 2} y={height - 4} fontSize={11} fontWeight={d.highlight ? '700' : '500'} fill={d.highlight ? colors.text : colors.textTertiary} textAnchor="middle">
                  {d.label}
                </SvgText>
                {isSel && (
                  <SvgText x={x + barW / 2} y={Math.max(12, baseY - barH - 6)} fontSize={11} fontWeight="800" fill={colors.text} textAnchor="middle">
                    {formatValue(d.value)}
                  </SvgText>
                )}
              </React.Fragment>
            );
          })}
        </Svg>
      )}
      {/* Transparent touch targets over each bar. */}
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.touchRow}>
          {data.map((d) => (
            <Pressable
              key={d.key}
              style={styles.touch}
              accessibilityRole="button"
              accessibilityLabel={`${d.label}: ${formatValue(d.value)}`}
              onPress={() => {
                void Haptics.selectionAsync();
                setSelected((s) => (s === d.key ? null : d.key));
              }}
            />
          ))}
        </View>
      </View>
      {allZero && emptyMessage && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.emptyOverlay]}>
          <AppText variant="footnote" color="textTertiary">
            {emptyMessage}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  touchRow: { flex: 1, flexDirection: 'row' },
  touch: { flex: 1 },
  emptyOverlay: { alignItems: 'center', justifyContent: 'center', paddingBottom: 24 },
});

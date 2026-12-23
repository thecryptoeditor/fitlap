import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from '../ui/AppText';
import { monotonePath, niceScale } from './chartUtils';

export interface LinePoint {
  date: Date;
  value: number;
}

export interface LineChartProps {
  data: LinePoint[];
  height?: number;
  color?: string;
  /** Optional horizontal reference line (e.g. target weight). */
  target?: { value: number; label: string } | null;
  formatValue?: (v: number) => string;
  formatDate?: (d: Date) => string;
  emptyMessage?: string;
  /** Called while the user scrubs; null when released. */
  onSelect?: (point: LinePoint | null) => void;
}

const PAD = { top: 16, right: 12, bottom: 26, left: 40 };

/**
 * Interactive time-series line chart: drag across it to scrub with a tooltip,
 * clear axis labels, gradient fill and an optional target line. Handles empty data.
 */
export function LineChart({
  data,
  height = 200,
  color,
  target,
  formatValue = (v) => v.toFixed(1),
  formatDate = (d) => `${d.getDate()}/${d.getMonth() + 1}`,
  emptyMessage = 'No data yet',
  onSelect,
}: LineChartProps) {
  const { colors } = useTheme();
  const stroke = color ?? colors.primary;
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const lastIndex = useRef<number | null>(null);

  const sorted = useMemo(() => [...data].sort((a, b) => a.date.getTime() - b.date.getTime()), [data]);

  const geometry = useMemo(() => {
    if (!width || !sorted.length) return null;
    const values = sorted.map((d) => d.value);
    if (target) values.push(target.value);
    const scale = niceScale(Math.min(...values), Math.max(...values));
    const t0 = sorted[0].date.getTime();
    const t1 = sorted[sorted.length - 1].date.getTime();
    const innerW = width - PAD.left - PAD.right;
    const innerH = height - PAD.top - PAD.bottom;
    const x = (t: number) => PAD.left + (t1 === t0 ? innerW / 2 : ((t - t0) / (t1 - t0)) * innerW);
    const y = (v: number) => PAD.top + innerH - ((v - scale.min) / (scale.max - scale.min)) * innerH;
    const points = sorted.map((d) => ({ x: x(d.date.getTime()), y: y(d.value) }));
    const line = monotonePath(points);
    const area = points.length > 1 ? `${line}L${points[points.length - 1].x},${PAD.top + innerH}L${points[0].x},${PAD.top + innerH}Z` : '';
    const xLabelIdx = sorted.length <= 2 ? sorted.map((_, i) => i) : [0, Math.floor((sorted.length - 1) / 2), sorted.length - 1];
    return { scale, points, line, area, y, innerH, xLabelIdx };
  }, [width, height, sorted, target]);

  const handleTouch = (e: GestureResponderEvent) => {
    if (!geometry) return;
    const tx = e.nativeEvent.locationX;
    let best = 0;
    for (let i = 1; i < geometry.points.length; i++) {
      if (Math.abs(geometry.points[i].x - tx) < Math.abs(geometry.points[best].x - tx)) best = i;
    }
    if (best !== lastIndex.current) {
      lastIndex.current = best;
      void Haptics.selectionAsync();
      setActive(best);
      onSelect?.(sorted[best]);
    }
  };
  const release = () => {
    lastIndex.current = null;
    setActive(null);
    onSelect?.(null);
  };

  if (!sorted.length) {
    return (
      <View style={[styles.empty, { height, backgroundColor: colors.surfaceAlt }]}>
        <AppText variant="subhead" color="textTertiary">
          {emptyMessage}
        </AppText>
      </View>
    );
  }

  const activePoint = active != null && geometry ? geometry.points[active] : null;
  const tooltipLeft = activePoint ? Math.min(Math.max(activePoint.x - 50, 0), width - 100) : 0;

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{ height }}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={handleTouch}
      onResponderMove={handleTouch}
      onResponderRelease={release}
      onResponderTerminate={release}
      accessibilityRole="image"
      accessibilityLabel={`Line chart with ${sorted.length} points, latest ${formatValue(sorted[sorted.length - 1].value)}`}
    >
      {geometry && (
        <Animated.View entering={FadeIn.duration(400)}>
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={stroke} stopOpacity={0.28} />
                <Stop offset="1" stopColor={stroke} stopOpacity={0} />
              </LinearGradient>
            </Defs>

            {geometry.scale.ticks.map((t) => (
              <React.Fragment key={t}>
                <Line x1={PAD.left} x2={width - PAD.right} y1={geometry.y(t)} y2={geometry.y(t)} stroke={colors.chartGrid} strokeWidth={1} />
                <SvgText x={PAD.left - 8} y={geometry.y(t) + 4} fontSize={10} fill={colors.textTertiary} textAnchor="end">
                  {formatValue(t)}
                </SvgText>
              </React.Fragment>
            ))}

            {geometry.xLabelIdx.map((i, k) => (
              <SvgText
                key={i}
                x={geometry.points[i].x}
                y={height - 6}
                fontSize={10}
                fill={colors.textTertiary}
                textAnchor={k === 0 && geometry.xLabelIdx.length > 1 ? 'start' : k === geometry.xLabelIdx.length - 1 && k > 0 ? 'end' : 'middle'}
              >
                {formatDate(sorted[i].date)}
              </SvgText>
            ))}

            {target && (
              <>
                <Line x1={PAD.left} x2={width - PAD.right} y1={geometry.y(target.value)} y2={geometry.y(target.value)} stroke={colors.success} strokeWidth={1.5} strokeDasharray="5 5" />
                <SvgText x={width - PAD.right} y={geometry.y(target.value) - 6} fontSize={10} fontWeight="700" fill={colors.success} textAnchor="end">
                  {target.label}
                </SvgText>
              </>
            )}

            {geometry.area ? <Path d={geometry.area} fill="url(#fill)" /> : null}
            <Path d={geometry.line} stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {sorted.length === 1 && <Circle cx={geometry.points[0].x} cy={geometry.points[0].y} r={5} fill={stroke} />}

            {activePoint ? (
              <>
                <Line x1={activePoint.x} x2={activePoint.x} y1={PAD.top} y2={PAD.top + geometry.innerH} stroke={colors.textTertiary} strokeWidth={1} strokeDasharray="3 3" />
                <Circle cx={activePoint.x} cy={activePoint.y} r={7} fill={colors.surface} stroke={stroke} strokeWidth={3} />
              </>
            ) : (
              <Circle cx={geometry.points[geometry.points.length - 1].x} cy={geometry.points[geometry.points.length - 1].y} r={5} fill={colors.surface} stroke={stroke} strokeWidth={3} />
            )}
          </Svg>
        </Animated.View>
      )}

      {active != null && (
        <View pointerEvents="none" style={[styles.tooltip, { left: tooltipLeft, backgroundColor: colors.text }]}>
          <AppText variant="footnote" weight="800" color="textInverse" align="center">
            {formatValue(sorted[active].value)}
          </AppText>
          <AppText variant="caption" color="textInverse" align="center" style={styles.tooltipDate}>
            {formatDate(sorted[active].date)}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tooltip: { position: 'absolute', top: -6, width: 100, paddingVertical: 6, borderRadius: 10 },
  tooltipDate: { opacity: 0.75 },
});

import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

/** The FitLap mark: an open lap ring with a dot in the gap. Drawn on a 24px grid. */
export function LogoMark({ size = 24, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      <Path d="M19.24 10.06A7.5 7.5 0 1 1 13.94 4.76" fill="none" stroke={color} strokeWidth={2.9} strokeLinecap="round" />
      <Circle cx={17.3} cy={6.7} r={1.75} fill={color} />
    </Svg>
  );
}

import { useState } from 'react';
import { niceScale } from './chartUtils';

export interface Bar {
  label: string;
  value: number;
  hot?: boolean;
}

const W = 640;
const PAD = { top: 12, right: 8, bottom: 24, left: 36 };

/** Responsive bar chart. `hot` bars use the signal colour (e.g. today or goal met). */
export function BarChart({ bars, height = 200, format = (v) => String(v), goal, emptyMessage }: { bars: Bar[]; height?: number; format?: (v: number) => string; goal?: number | null; emptyMessage?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!bars.length || (emptyMessage && bars.every((b) => b.value <= 0)))
    return emptyMessage ? (
      <div className="chart-empty" style={{ height }}>
        {emptyMessage}
      </div>
    ) : null;
  const max = Math.max(...bars.map((b) => b.value), goal ?? 0, 1);
  const scale = niceScale(0, max, 4);
  const iw = W - PAD.left - PAD.right;
  const ih = height - PAD.top - PAD.bottom;
  const slot = iw / bars.length;
  const bw = Math.min(36, slot * 0.56);
  const y = (v: number) => PAD.top + ih - (v / (scale.max || 1)) * ih;
  const step = Math.max(1, Math.ceil(bars.length / 12));

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Bar chart" onPointerLeave={() => setHover(null)}>
        {scale.ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="axis-text" x={PAD.left - 8} y={y(t) + 3} textAnchor="end">
              {format(t)}
            </text>
          </g>
        ))}
        {goal != null && goal > 0 && <line className="target" x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} />}
        {bars.map((b, i) => {
          const cx = PAD.left + slot * i + slot / 2;
          const top = b.value > 0 ? Math.min(y(b.value), PAD.top + ih - 6) : PAD.top + ih - 6;
          return (
            <g key={i} onPointerEnter={() => setHover(i)}>
              <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={ih} fill="transparent" />
              <rect className={`bar${b.value <= 0 ? ' bar--empty' : b.hot || hover === i ? ' bar--hot' : ''}`} x={cx - bw / 2} y={top} width={bw} height={PAD.top + ih - top} rx={Math.min(8, bw / 2)} />
              {(i % step === 0 || i === bars.length - 1) && (
                <text className="axis-text" x={cx} y={height - 6} textAnchor="middle">
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hover != null && (
        <div className="chart__tip" style={{ left: `${((PAD.left + slot * hover + slot / 2) / W) * 100}%`, top: `${(y(bars[hover].value) / height) * 100}%` }}>
          {bars[hover].label} · {format(bars[hover].value)}
        </div>
      )}
    </div>
  );
}

import { useId, useMemo, useState } from 'react';
import { monotonePath, niceScale } from './chartUtils';

export interface LinePoint {
  label: string;
  value: number;
}

const W = 640;
const PAD = { top: 16, right: 12, bottom: 26, left: 44 };

/** Responsive line chart with an optional dashed target and a hover readout. */
export function LineChart({ points, height = 220, target, targetLabel, format = (v) => String(v), area = true, emptyMessage }: { points: LinePoint[]; height?: number; target?: number | null; targetLabel?: string; format?: (v: number) => string; area?: boolean; emptyMessage?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const clip = useId();
  const fill = useId();

  const geo = useMemo(() => {
    const values = points.map((p) => p.value);
    if (target != null) values.push(target);
    const scale = niceScale(Math.min(...values), Math.max(...values), 4);
    const iw = W - PAD.left - PAD.right;
    const ih = height - PAD.top - PAD.bottom;
    const x = (i: number) => PAD.left + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
    const y = (v: number) => PAD.top + ih - ((v - scale.min) / (scale.max - scale.min || 1)) * ih;
    const xy = points.map((p, i) => ({ x: x(i), y: y(p.value) }));
    const path = monotonePath(xy);
    let len = 0;
    for (let i = 1; i < xy.length; i++) len += Math.hypot(xy[i].x - xy[i - 1].x, xy[i].y - xy[i - 1].y);
    return { scale, x, y, xy, path, len: Math.ceil(len * 1.3) + 10, ih };
  }, [points, target, height]);

  if (!points.length)
    return emptyMessage ? (
      <div className="chart-empty" style={{ height }}>
        {emptyMessage}
      </div>
    ) : null;
  const step = Math.max(1, Math.ceil(points.length / 6));
  const h = hover != null ? geo.xy[hover] : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    for (let i = 1; i < geo.xy.length; i++) if (Math.abs(geo.xy[i].x - px) < Math.abs(geo.xy[best].x - px)) best = i;
    setHover(best);
  };

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${height}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label="Line chart">
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="area-stop-a" />
            <stop offset="1" className="area-stop-b" />
          </linearGradient>
          <clipPath id={clip}>
            <rect x={PAD.left} y={0} width={W - PAD.left - PAD.right} height={height} />
          </clipPath>
        </defs>
        {geo.scale.ticks.map((t) => (
          <g key={t}>
            <line className="grid-line" x1={PAD.left} x2={W - PAD.right} y1={geo.y(t)} y2={geo.y(t)} />
            <text className="axis-text" x={PAD.left - 8} y={geo.y(t) + 3} textAnchor="end">
              {format(t)}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          i % step === 0 || i === points.length - 1 ? (
            <text key={i} className="axis-text" x={geo.x(i)} y={height - 6} textAnchor="middle">
              {p.label}
            </text>
          ) : null,
        )}
        {target != null && (
          <>
            <line className="target" x1={PAD.left} x2={W - PAD.right} y1={geo.y(target)} y2={geo.y(target)} />
            {targetLabel && (
              <text className="target-text" x={W - PAD.right} y={geo.y(target) - 6} textAnchor="end">
                {targetLabel}
              </text>
            )}
          </>
        )}
        <g clipPath={`url(#${clip})`}>
          {area && geo.xy.length > 1 && <path fill={`url(#${fill})`} d={`${geo.path}L${geo.xy[geo.xy.length - 1].x},${PAD.top + geo.ih}L${geo.xy[0].x},${PAD.top + geo.ih}Z`} />}
        </g>
        <path className="line line--draw" d={geo.path} style={{ ['--len' as string]: geo.len }} />
        {geo.xy.length === 1 && <circle className="hover-dot" cx={geo.xy[0].x} cy={geo.xy[0].y} r={4} />}
        {h && (
          <>
            <line className="hover-line" x1={h.x} x2={h.x} y1={PAD.top} y2={PAD.top + geo.ih} />
            <circle className="hover-dot" cx={h.x} cy={h.y} r={4.5} />
          </>
        )}
      </svg>
      {h && hover != null && (
        <div className="chart__tip" style={{ left: `${(h.x / W) * 100}%`, top: `${(h.y / height) * 100}%` }}>
          {points[hover].label} · {format(points[hover].value)}
        </div>
      )}
    </div>
  );
}

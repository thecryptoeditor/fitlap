/** The fitlap mark: an open lap ring with a dot in the gap. Drawn on a 24px grid. */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19.24 10.06A7.5 7.5 0 1 1 13.94 4.76" fill="none" stroke="currentColor" strokeWidth={2.9} strokeLinecap="round" />
      <circle cx={17.3} cy={6.7} r={1.75} fill="currentColor" />
    </svg>
  );
}

/** Mark in a gradient tile, as on the app icon. */
export function LogoBadge({ size = 36 }: { size?: number }) {
  return (
    <span className="logo-badge" style={{ width: size, height: size, borderRadius: size * 0.28 }}>
      <LogoMark size={size * 0.62} />
    </span>
  );
}

export function Brand() {
  return (
    <span className="brand">
      <LogoBadge size={34} />
      fitlap
    </span>
  );
}

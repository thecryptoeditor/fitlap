import { Icon } from './Icon';

const SPARKS = [
  { x: -78, y: -36, size: 8 },
  { x: 74, y: -44, size: 6 },
  { x: -64, y: 34, size: 5 },
  { x: 82, y: 26, size: 7 },
  { x: 0, y: -62, size: 5 },
];

/** Shown at the top of the summary right after finishing a workout. */
export function CelebrationCard({ records, sets }: { records: number; sets: number }) {
  return (
    <div className="celebrate" role="status">
      <div className="celebrate__badge-wrap" aria-hidden>
        <span className="celebrate__glow" />
        {SPARKS.map((s, i) => (
          <span key={i} className="celebrate__spark" style={{ width: s.size, height: s.size, ['--x' as string]: `${s.x}px`, ['--y' as string]: `${s.y}px`, animationDelay: `${250 + i * 70}ms` }} />
        ))}
        <span className="celebrate__badge">
          <Icon name={records ? 'trophy' : 'catBiceps'} size={32} strokeWidth={1.9} />
        </span>
      </div>
      <h2 className="t-title2">Workout complete!</h2>
      <p className="t-subhead celebrate__sub">{records ? `${records} new personal record${records === 1 ? '' : 's'}. Outstanding.` : `${sets} sets done. Consistency builds strength.`}</p>
    </div>
  );
}

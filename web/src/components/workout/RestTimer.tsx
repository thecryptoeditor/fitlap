import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNow } from '../../hooks/useNow';
import { formatClock } from '../../utils/format';
import { Meter } from '../ui';

export interface RestState {
  endsAt: number;
  total: number;
}

/** A short two-tone beep, made with Web Audio so there's no sound file to load. */
function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.18].forEach((t, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = i ? 1046 : 784;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + 0.17);
    });
    setTimeout(() => void ctx.close(), 600);
  } catch {
    /* audio not available */
  }
}

/** Rest countdown pinned to the bottom of the screen after a set is ticked off. */
export function RestTimer({ rest, onChange }: { rest: RestState; onChange: (rest: RestState | null) => void }) {
  const now = useNow(250);
  const remaining = Math.max(0, Math.ceil((rest.endsAt - now) / 1000));
  const notified = useRef(false);

  useEffect(() => {
    notified.current = false;
  }, [rest.endsAt]);

  useEffect(() => {
    if (remaining === 0 && !notified.current) {
      notified.current = true;
      beep();
      const t = setTimeout(() => onChange(null), 1800);
      return () => clearTimeout(t);
    }
  }, [remaining, onChange]);

  const adjust = (seconds: number) => onChange({ endsAt: Math.max(Date.now(), rest.endsAt + seconds * 1000), total: Math.max(1, rest.total + seconds) });

  return createPortal(
    <div className="rest" role="timer" aria-live="polite">
      <div className="rest__row">
        <div>
          <span className="label">{remaining === 0 ? 'Rest over. Next set.' : 'Rest'}</span>
          <div className="rest__clock num">{formatClock(remaining)}</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn--sm" onClick={() => adjust(-15)}>
            −15s
          </button>
          <button type="button" className="btn btn--sm" onClick={() => adjust(15)}>
            +15s
          </button>
          <button type="button" className="btn btn--sm btn--primary" onClick={() => onChange(null)}>
            Skip
          </button>
        </div>
      </div>
      <Meter percent={(remaining / rest.total) * 100} label="Rest remaining" />
    </div>,
    document.body,
  );
}

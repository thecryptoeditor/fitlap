import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNow } from '../../hooks/useNow';
import { formatClock } from '../../utils/format';
import { Icon } from '../Icon';
import { ProgressBar } from '../ui';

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
      <div className="row" style={{ gap: 10 }}>
        <Icon name="stopwatch" size={22} strokeWidth={2} className="c-primary" />
        <div className="grow">
          <div className="t-caption c2">{remaining === 0 ? 'Rest over. Next set!' : 'Rest'}</div>
          <div className="t-title3 w8 tnum">{formatClock(remaining)}</div>
        </div>
        <button type="button" className="rest__btn" onClick={() => adjust(-15)} aria-label="Minus 15 seconds">
          −15
        </button>
        <button type="button" className="rest__btn" onClick={() => adjust(15)} aria-label="Plus 15 seconds">
          +15
        </button>
        <button type="button" className="rest__btn rest__btn--primary" onClick={() => onChange(null)} aria-label="Skip rest">
          Skip
        </button>
      </div>
      <ProgressBar progress={(remaining / rest.total) * 100} height={4} label="Rest remaining" />
    </div>,
    document.body,
  );
}

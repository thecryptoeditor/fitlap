import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Icon, type IconName } from '../components/Icon';
import { LogoMark } from '../components/Logo';
import { useTheme } from '../theme';
import { formatClock } from '../utils/format';
import '../styles/landing.css';

/*
 * The landing page keeps its own look, separate from the app, so it has its own small
 * button and wordmark pieces styled by landing.css.
 */
function Wordmark() {
  return (
    <span className="wordmark">
      <span className="wordmark__mark">
        <LogoMark size={20} />
      </span>
      fitlap
    </span>
  );
}

function ButtonLink({ to, variant, size, arrow, children }: { to: string; variant?: 'primary'; size?: 'sm' | 'lg'; arrow?: boolean; children: ReactNode }) {
  const cls = ['btn', variant && `btn--${variant}`, size && `btn--${size}`].filter(Boolean).join(' ');
  return (
    <Link to={to} className={cls}>
      {children}
      {arrow && <Icon name="arrowRight" size={16} className="arrow" />}
    </Link>
  );
}

function IconButton({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button type="button" className="icon-btn" aria-label={label} title={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}

/** A sample workout that plays on a loop in the hero, so visitors see the product at work. */
const DEMO_SETS = [
  { name: 'Back Squat', detail: '100 kg × 5' },
  { name: 'Back Squat', detail: '100 kg × 5' },
  { name: 'Romanian Deadlift', detail: '80 kg × 8' },
  { name: 'Walking Lunge', detail: '20 kg × 12' },
  { name: 'Plank', detail: '1:00' },
];

function LapBoard() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const cycle = tick % 16;
  const done = Math.min(DEMO_SETS.length, Math.floor(cycle / 3));
  const pr = done >= 2;

  return (
    <div className="lapboard" aria-label="Sample workout">
      <div className="lapboard__head">
        <span className="label">
          <span className="dot dot--live" style={{ display: 'inline-block', marginRight: 8 }} />
          Live · Leg day
        </span>
        <span className="label">Sample</span>
      </div>
      <div className="lapboard__clock">{formatClock(1440 + tick)}</div>
      {DEMO_SETS.map((s, i) => (
        <div key={i} className={`lapboard__row${i === done ? ' lapboard__row--active' : i < done ? ' lapboard__row--done' : ''}`}>
          <span className="label">{String(i + 1).padStart(2, '0')}</span>
          <span>{s.name}</span>
          <span className="num">{s.detail}</span>
          <span style={{ width: 18, color: i < done ? 'var(--ok)' : 'var(--ink-4)' }}>{i < done ? <Icon name="check" size={16} /> : '·'}</span>
        </div>
      ))}
      <div className="lapboard__row" style={{ gridTemplateColumns: '1fr auto' }}>
        <span className="label">Personal record</span>
        <span className={`tag${pr ? ' tag--signal' : ''}`}>{pr ? 'Back Squat · 100 kg' : 'Waiting'}</span>
      </div>
    </div>
  );
}

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'play', title: 'Train live', body: 'Start a workout, tick off sets as you go, and let the rest timer count you back in. Everything saves as you type.' },
  { icon: 'trophy', title: 'Records, automatically', body: 'Heaviest weight, most reps, best volume and estimated one-rep max are spotted the moment you finish.' },
  { icon: 'scale', title: 'Weight that makes sense', body: 'Log your weight, see the trend line, your weekly average and how far you are from your target.' },
  { icon: 'target', title: 'Goals with teeth', body: 'Weekly workouts, daily minutes, a target weight or a lift. Progress updates itself from what you log.' },
  { icon: 'grid', title: 'A real exercise library', body: '59 exercises with instructions and tips, filtered by muscle, equipment and difficulty.' },
  { icon: 'calendar', title: 'See the streak', body: 'A calendar of every session, your best weeks and how consistent you have really been.' },
];

const SPEC: [string, string][] = [
  ['59', 'Exercises built in'],
  ['4', 'Record types tracked'],
  ['5', 'Kinds of goals'],
  ['0', 'Ads or subscriptions'],
];

function PulseLine() {
  return (
    <svg className="pulse" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden>
      <path d="M0 60 H520 L548 60 L566 18 L590 86 L612 8 L634 72 L650 60 H940 L962 60 L978 34 L996 76 L1012 60 H1440" />
    </svg>
  );
}

export function Landing() {
  const { status } = useAuth();
  const { resolved, toggle } = useTheme();
  const signedIn = status === 'signedIn';

  return (
    <div className="landing">
      <header className="lhead">
        <Link to="/">
          <Wordmark />
        </Link>
        <nav>
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <IconButton icon={resolved === 'dark' ? 'sun' : 'moon'} label="Switch theme" onClick={toggle} />
          {signedIn ? (
            <ButtonLink to="/app" variant="primary" size="sm" arrow>
              Open app
            </ButtonLink>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <ButtonLink to="/register" variant="primary" size="sm" arrow>
                Start free
              </ButtonLink>
            </>
          )}
        </nav>
      </header>

      <div className="lwrap">
        <section className="hero">
          <div className="hero__copy">
            <span className="label">
              <span className="signal">00 / </span>Personal training log
            </span>
            <h1 className="hero__title">
              Every rep,
              <br />
              on the <em>record.</em>
            </h1>
            <p className="hero__lede">fitlap is a fast, quiet place to plan workouts, log every set and watch your numbers climb. On the web and on your iPhone.</p>
            <div className="hero__cta">
              <ButtonLink to={signedIn ? '/app' : '/register'} variant="primary" size="lg" arrow>
                {signedIn ? 'Open fitlap' : 'Start your first lap'}
              </ButtonLink>
              {!signedIn && (
                <ButtonLink to="/login" size="lg">
                  I have an account
                </ButtonLink>
              )}
            </div>
          </div>
          <div className="hero__side">
            <LapBoard />
          </div>
          <PulseLine />
        </section>
      </div>

      <div className="ticker" aria-hidden>
        <div className="ticker__track">
          {[0, 1].map((k) => (
            <span key={k} style={{ display: 'contents' }}>
              {['Live set logging', 'Rest timer', 'Auto PR detection', 'Weight trends', 'Weekly goals', 'Streaks', 'Exercise library', 'Light and dark', 'Works on iPhone'].map((t) => (
                <span key={t + k} className="ticker__item">
                  <b>+</b> {t}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="lwrap">
        <section className="lsection" id="features">
          <div className="lsection__head">
            <span className="label">
              <span className="signal">01 / </span>What it does
            </span>
            <h2 className="lsection__title">Built for the hour you spend under the bar.</h2>
          </div>
          <div className="sheet cols-3">
            {FEATURES.map((f, i) => (
              <article key={f.title} className="feature">
                <div className="cell__head">
                  <Icon name={f.icon} size={28} strokeWidth={1.5} className="feature__glyph" />
                  <span className="label">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="lsection">
          <div className="lsection__head">
            <span className="label">
              <span className="signal">02 / </span>By the numbers
            </span>
            <h2 className="lsection__title">Small on purpose.</h2>
          </div>
          <div className="spec">
            {SPEC.map(([v, l]) => (
              <div key={l} className="spec__item">
                <span className="spec__value">{v}</span>
                <span className="label">{l}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="lsection" id="how">
          <div className="lsection__head">
            <span className="label">
              <span className="signal">03 / </span>How it works
            </span>
            <h2 className="lsection__title">Three steps. Then just show up.</h2>
          </div>
          <div className="sheet cols-3">
            {[
              ['Set up', 'Tell fitlap your height, weight and what you are training for. It takes a minute.'],
              ['Plan or just start', 'Build a plan from the library, repeat last week, or start an empty workout and add as you go.'],
              ['Watch it add up', 'Volume, streaks, records and your weight trend update every time you finish.'],
            ].map(([t, b], i) => (
              <div key={t} className="feature" style={{ minHeight: 200 }}>
                <span className="spec__value signal">{String(i + 1).padStart(2, '0')}</span>
                <h3>{t}</h3>
                <p>{b}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="cta-band">
        <div className="lwrap" style={{ display: 'grid', gap: 32 }}>
          <span className="label" style={{ color: 'inherit' }}>
            04 / Ready
          </span>
          <h2>
            Start your
            <br />
            first lap.
          </h2>
          <div>
            <ButtonLink to={signedIn ? '/app' : '/register'} size="lg" arrow>
              {signedIn ? 'Open fitlap' : 'Create a free account'}
            </ButtonLink>
          </div>
        </div>
      </section>

      <footer className="lfoot">
        <Wordmark />
        <span className="label">Made for lifting, not for scrolling</span>
      </footer>
    </div>
  );
}

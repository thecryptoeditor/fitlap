import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useMe } from '../hooks/useProfile';
import { useNow } from '../hooks/useNow';
import { useActiveSession } from '../hooks/useWorkouts';
import { useTheme } from '../theme';
import { formatClock } from '../utils/format';
import { Icon, type IconName } from './Icon';
import { Brand } from './Logo';
import { Avatar, IconButton, LoadingState } from './ui';

/** Same five tabs as the iPhone app. `match` lists the paths that light each tab up. */
const TABS: { to: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { to: '/app', label: 'Home', icon: 'home', match: (p) => p === '/app' || p === '/app/' },
  { to: '/app/library', label: 'Exercises', icon: 'dumbbell', match: (p) => p.startsWith('/app/library') },
  { to: '/app/train', label: 'Workout', icon: 'figure', match: (p) => /^\/app\/(train|session|history|calendar)/.test(p) },
  { to: '/app/progress', label: 'Progress', icon: 'chart', match: (p) => p.startsWith('/app/progress') },
  { to: '/app/profile', label: 'Profile', icon: 'personCircle', match: (p) => p.startsWith('/app/profile') },
];

/**
 * Hides the phone tab bar while scrolling down and brings it back when scrolling up
 * or on reaching the bottom of the page, like the app does.
 */
function useTabBarHidden(pathname: string) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    setHidden(false);
    last.current = window.scrollY;
  }, [pathname]);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 24;
      if (y < 40 || atBottom) setHidden(false);
      else if (y > last.current + 6) setHidden(true);
      else if (y < last.current - 6) setHidden(false);
      last.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return hidden;
}

function useElapsed(startedAt: string | undefined) {
  const now = useNow(1000, !!startedAt);
  return startedAt ? Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000)) : 0;
}

/** Sidebar card for a workout in progress. */
function LiveCard() {
  const { data } = useActiveSession();
  const elapsed = useElapsed(data?.startedAt);
  if (!data) return null;
  return (
    <Link to={`/app/session/${data.id}`} className="live-card">
      <span className="t-overline live-card__label">
        <span className="live-dot" /> Workout in progress
      </span>
      <span className="t-headline clip">{data.name}</span>
      <span className="t-title2 tnum">{formatClock(elapsed)}</span>
    </Link>
  );
}

/** Floating pill above the phone tab bar for a workout in progress. */
function LiveBar({ lifted }: { lifted: boolean }) {
  const { data } = useActiveSession();
  const { pathname } = useLocation();
  const elapsed = useElapsed(data?.startedAt);
  if (!data || pathname.startsWith('/app/session/')) return null;
  return (
    <Link to={`/app/session/${data.id}`} className={`live-bar${lifted ? '' : ' live-bar--low'}`}>
      <span className="live-dot" />
      <span className="t-subhead w7 clip live-bar__name">{data.name}</span>
      <span className="t-subhead w7 tnum">{formatClock(elapsed)}</span>
      <Icon name="playFill" size={16} />
    </Link>
  );
}

export function AppShell() {
  const { resolved, toggle } = useTheme();
  const me = useMe().data!;
  const { pathname } = useLocation();
  const hidden = useTabBarHidden(pathname);
  // The live workout screen has its own sticky footer, so the tab bar steps aside there.
  const inSession = pathname.startsWith('/app/session/');

  return (
    <div className="shell">
      <aside className="side">
        <Link to="/app" className="side__brand">
          <Brand />
        </Link>
        <nav className="side__nav" aria-label="Main">
          {TABS.map((t) => (
            <Link key={t.to} to={t.to} className="side__link" aria-current={t.match(pathname) ? 'page' : undefined}>
              <Icon name={t.icon} size={22} strokeWidth={1.9} />
              {t.label}
            </Link>
          ))}
        </nav>
        <LiveCard />
        <div className="side__foot">
          <Link to="/app/profile" className="side__user">
            <Avatar name={me.name} size={36} />
            <span className="side__who">
              <span className="t-subhead w6 clip">{me.name}</span>
              <span className="t-caption c3 clip">{me.email}</span>
            </span>
          </Link>
          <IconButton icon={resolved === 'dark' ? 'sun' : 'moon'} label="Switch theme" tone="soft" onClick={toggle} />
        </div>
      </aside>

      <main className="main">
        <Suspense fallback={<LoadingState />}>
          <Outlet />
        </Suspense>
      </main>

      <LiveBar lifted={!hidden && !inSession} />
      <nav className={`tabbar${hidden || inSession ? ' tabbar--hidden' : ''}`} aria-label="Main">
        {TABS.map((t) => {
          const on = t.match(pathname);
          return (
            <Link key={t.to} to={t.to} className="tabbar__item" aria-current={on ? 'page' : undefined}>
              <Icon name={t.icon} size={24} strokeWidth={on ? 2.2 : 1.8} />
              <span>{t.label}</span>
            </Link>
          );
        })}
      </nav>
      <ScrollRestoration />
    </div>
  );
}

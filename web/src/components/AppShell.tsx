import { Suspense } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useDashboard } from '../hooks/useDashboard';
import { useMe } from '../hooks/useProfile';
import { useActiveSession } from '../hooks/useWorkouts';
import { useNow } from '../hooks/useNow';
import { useTheme } from '../theme';
import { formatClock, formatDuration, formatVolume, formatWeight } from '../utils/format';
import { Icon, type IconName } from './Icon';
import { Avatar, IconButton, Loading } from './ui';

const NAV: { to: string; label: string; short: string; icon: IconName; end?: boolean }[] = [
  { to: '/app', label: 'Today', short: 'Today', icon: 'home', end: true },
  { to: '/app/train', label: 'Train', short: 'Train', icon: 'dumbbell' },
  { to: '/app/library', label: 'Library', short: 'Library', icon: 'grid' },
  { to: '/app/progress', label: 'Progress', short: 'Progress', icon: 'chart' },
  { to: '/app/calendar', label: 'Calendar', short: 'Calendar', icon: 'calendar' },
  { to: '/app/history', label: 'History', short: 'History', icon: 'list' },
];

export function Wordmark() {
  return (
    <span className="wordmark">
      <span className="wordmark__mark">
        <Icon name="bolt" size={18} />
      </span>
      fitlap
    </span>
  );
}

/** Live stats scrolling across the top, like a race timing board. */
function Ticker() {
  const { data } = useDashboard();
  const me = useMe().data;
  if (!data || !me) return <div className="ticker" />;
  const unit = data.user.unit;
  const items: [string, string][] = [
    ['This week', `${data.week.workouts}/${data.week.goal} workouts`],
    ['Today', `${data.today.activeMinutes} active min`],
    ['Week volume', formatVolume(data.week.volumeKg, unit)],
    ['Week time', formatDuration(data.week.durationSeconds)],
    ['All time', `${data.totals.workouts} workouts`],
    ['Records', `${data.totals.personalRecords} PRs`],
    ['Weight', formatWeight(data.weight.currentKg, unit)],
    ['Lifted', formatVolume(data.totals.volumeKg, unit)],
  ];
  if (data.recentRecords[0]) items.push(['Latest PR', data.recentRecords[0].exerciseName]);
  const row = items.map(([k, v], i) => (
    <span key={i} className="ticker__item">
      {k} <b>{v}</b>
    </span>
  ));
  return (
    <div className="ticker" aria-label="Your stats">
      <div className="ticker__track">
        {row}
        <span aria-hidden style={{ display: 'contents' }}>
          {row}
        </span>
      </div>
    </div>
  );
}

function LiveSession() {
  const { data } = useActiveSession();
  const now = useNow(1000, !!data);
  if (!data) return null;
  const elapsed = Math.max(0, Math.floor((now - new Date(data.startedAt).getTime()) / 1000));
  return (
    <Link to={`/app/session/${data.id}`} className="side__live">
      <span className="label">
        <span className="dot dot--live" style={{ display: 'inline-block', background: 'currentColor', marginRight: 6 }} />
        Live workout
      </span>
      <span className="num" style={{ fontSize: 28 }}>
        {formatClock(elapsed)}
      </span>
      <span style={{ fontWeight: 550 }}>{data.name}</span>
    </Link>
  );
}

export function AppShell() {
  const { signOut } = useAuth();
  const { resolved, toggle } = useTheme();
  const me = useMe().data!;

  return (
    <div className="shell">
      <aside className="side">
        <div className="side__brand">
          <Link to="/app">
            <Wordmark />
          </Link>
        </div>
        <nav className="side__nav" aria-label="Main">
          {NAV.map((n, i) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              <span className="label">{String(i + 1).padStart(2, '0')}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <LiveSession />
        <div className="side__foot">
          <Link to="/app/profile" className="side__user">
            <Avatar name={me.name} size={32} />
            <span>{me.name}</span>
          </Link>
          <IconButton icon={resolved === 'dark' ? 'sun' : 'moon'} label="Switch theme" onClick={toggle} />
          <IconButton icon="logout" label="Sign out" onClick={() => void signOut()} />
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <Link to="/app">
            <Wordmark />
          </Link>
          <div style={{ display: 'flex', gap: 4 }}>
            <IconButton icon={resolved === 'dark' ? 'sun' : 'moon'} label="Switch theme" onClick={toggle} />
            <Link to="/app/profile" aria-label="Profile">
              <Avatar name={me.name} size={34} />
            </Link>
          </div>
        </div>
        <Ticker />
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </div>

      <nav className="bottom-nav" aria-label="Main">
        {NAV.slice(0, 5).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <Icon name={n.icon} size={20} />
            {n.short}
          </NavLink>
        ))}
      </nav>
      <ScrollRestoration />
    </div>
  );
}

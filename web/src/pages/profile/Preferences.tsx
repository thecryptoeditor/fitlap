import { useState } from 'react';
import { useNavigate } from 'react-router';
import { errorMessage } from '../../api/client';
import type { UserPreferences } from '../../api/types';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { Button, Card, Chip, Screen, SegmentedControl } from '../../components/ui';
import { useUpdateProfile, useUser } from '../../hooks/useProfile';
import { ACCENTS, useTheme, type AccentName, type ThemeMode } from '../../theme';
import { formatClock } from '../../utils/format';

const MINUTES = [15, 20, 30, 45, 60, 90];
const RESTS = [30, 60, 90, 120, 180];

/** Same as the app's "Units & goals" screen. Theme and accent apply straight away; the rest saves with the button. */
export function Preferences() {
  const user = useUser();
  const toast = useToast();
  const navigate = useNavigate();
  const update = useUpdateProfile();
  const { mode, setMode, accent, setAccent } = useTheme();
  const [prefs, setPrefs] = useState<UserPreferences>(user.preferences);
  const set = <K extends keyof UserPreferences>(k: K, v: UserPreferences[K]) => setPrefs((p) => ({ ...p, [k]: v }));

  const save = () =>
    update.mutate(
      { preferences: prefs },
      {
        onSuccess: () => {
          toast('Preferences saved');
          void navigate('/app/profile');
        },
        onError: (e) => toast(errorMessage(e), 'error'),
      },
    );

  return (
    <Screen
      back={{ to: '/app/profile', label: 'Profile' }}
      title="Units & goals"
      subtitle="How fitlap looks and what it counts towards"
      right={
        <Button size="md" className="wide-only" loading={update.isPending} onClick={save}>
          Save
        </Button>
      }
    >
      <div className="cards-2">
        <Card className="stack span-all" style={{ gap: 14 }}>
          <div>
            <h2 className="t-headline">Appearance</h2>
            <p className="t-footnote c2">Follow your device, or pick light or dark.</p>
          </div>
          <SegmentedControl<ThemeMode>
            label="Theme"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <span className="t-footnote w6 c2">Accent colour</span>
          <div className="accents" role="radiogroup" aria-label="Accent colour">
            {(Object.keys(ACCENTS) as AccentName[]).map((name) => {
              const a = ACCENTS[name];
              const on = name === accent;
              return (
                <button key={name} type="button" role="radio" aria-checked={on} className="accent" onClick={() => setAccent(name)} aria-label={`${a.label} accent colour`}>
                  <span className="accent__ring" style={{ borderColor: on ? a.gradient[1] : 'transparent' }}>
                    <span
                      className="accent__swatch"
                      style={{
                        background: `linear-gradient(135deg, ${a.gradient[0]}, ${a.gradient[1]})`,
                      }}
                    >
                      {on && <Icon name="check" size={20} strokeWidth={2.6} />}
                    </span>
                  </span>
                  <span className={`t-caption ${on ? 'w7' : 'c2'}`}>{a.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="stack" style={{ gap: 14 }}>
          <h2 className="t-headline">Weight unit</h2>
          <SegmentedControl
            label="Weight unit"
            value={prefs.unit}
            onChange={(v) => set('unit', v)}
            options={[
              { value: 'kg', label: 'Kilograms (kg)' },
              { value: 'lbs', label: 'Pounds (lbs)' },
            ]}
          />
        </Card>

        <Card className="stack" style={{ gap: 14 }}>
          <h2 className="t-headline">Weekly workout goal</h2>
          <div className="chip-wrap">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <Chip key={n} label={`${n} / week`} selected={prefs.weeklyWorkoutGoal === n} onClick={() => set('weeklyWorkoutGoal', n)} />
            ))}
          </div>
        </Card>

        <Card className="stack" style={{ gap: 14 }}>
          <h2 className="t-headline">Daily active minutes goal</h2>
          <div className="chip-wrap">
            {MINUTES.map((n) => (
              <Chip key={n} label={`${n} min`} selected={prefs.dailyActivityGoalMinutes === n} onClick={() => set('dailyActivityGoalMinutes', n)} />
            ))}
          </div>
        </Card>

        <Card className="stack" style={{ gap: 14 }}>
          <h2 className="t-headline">Default rest timer</h2>
          <div className="chip-wrap">
            {RESTS.map((n) => (
              <Chip key={n} label={formatClock(n)} selected={prefs.defaultRestSeconds === n} onClick={() => set('defaultRestSeconds', n)} />
            ))}
          </div>
        </Card>
      </div>

      <div className="sticky-footer narrow-only">
        <Button block loading={update.isPending} onClick={save}>
          Save
        </Button>
      </div>
    </Screen>
  );
}

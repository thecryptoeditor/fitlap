import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { Avatar, Badge, Card, Confirm, ListGroup, ListRow, Screen } from '../../components/ui';
import { useUser } from '../../hooks/useProfile';
import { ACCENTS, useTheme } from '../../theme';
import { formatWeight, label } from '../../utils/format';

export function Profile() {
  const user = useUser();
  const { signOut } = useAuth();
  const { mode, resolved, accent } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);
  const unit = user.preferences.unit;
  const facts = [
    { label: 'Age', value: user.age != null ? String(user.age) : '—' },
    { label: 'Height', value: user.heightCm ? `${user.heightCm} cm` : '—' },
    { label: 'BMI', value: user.bmi != null ? String(user.bmi) : '—' },
  ];

  return (
    <Screen title="Profile">
      <div className="ws ws--left">
        <aside className="ws__side">
          <Card className="profile-hero">
            <Avatar name={user.name} size={84} />
            <h2 className="t-title2">{user.name}</h2>
            <p className="t-subhead c2">{user.email}</p>
            <div className="badges" style={{ justifyContent: 'center', marginTop: 6 }}>
              <Badge label={label(user.fitnessLevel)} tone="primary" />
              <Badge label={label(user.preferredWorkoutType)} tone="accent" />
            </div>
            <div className="profile-hero__facts">
              {facts.map((f) => (
                <div key={f.label}>
                  <div className="t-headline w8">{f.value}</div>
                  <div className="t-caption c2">{f.label}</div>
                </div>
              ))}
            </div>
          </Card>
          <ListGroup className="ws-last">
            <ListRow icon="logout" title="Log out" destructive chevron={false} onClick={() => setLoggingOut(true)} />
            <ListRow icon="trash" title="Delete account" destructive to="/app/profile/delete" />
          </ListGroup>
        </aside>

        <div className="ws__main cards-2">
          <ListGroup title="Body">
            <ListRow icon="scale" title="Current weight" value={formatWeight(user.currentWeightKg, unit)} />
            <ListRow icon="flag" tint="success" title="Target weight" value={formatWeight(user.targetWeightKg, unit)} />
            <ListRow icon="trophy" tint="warning" title="Goals" value={user.fitnessGoals.length ? user.fitnessGoals.map(label).join(', ') : 'Not set'} />
          </ListGroup>

          <ListGroup title="Account">
            <ListRow icon="user" title="Edit profile" to="/app/profile/edit" />
            <ListRow icon="sliders" tint="accent" title="Units & goals" value={unit.toUpperCase()} to="/app/profile/preferences" />
            <ListRow icon="lock" tint="info" title="Change password" to="/app/profile/password" />
          </ListGroup>

          <ListGroup title="Training">
            <ListRow icon="calendar" tint="success" title="Weekly goal" value={`${user.preferences.weeklyWorkoutGoal} workouts`} to="/app/profile/preferences" />
            <ListRow icon="clock" tint="info" title="Daily active minutes" value={`${user.preferences.dailyActivityGoalMinutes} min`} to="/app/profile/preferences" />
            <ListRow icon="stopwatch" tint="warning" title="Rest timer" value={`${user.preferences.defaultRestSeconds}s`} to="/app/profile/preferences" />
          </ListGroup>

          <ListGroup title="Appearance">
            <ListRow
              icon={resolved === 'dark' ? 'moon' : 'sun'}
              tint="accent"
              title="Theme"
              value={`${mode === 'system' ? 'System' : label(mode)} · ${ACCENTS[accent].label}`}
              to="/app/profile/preferences"
            />
          </ListGroup>
        </div>
      </div>

      {loggingOut && <Confirm title="Log out?" message="You can log back in at any time." confirmLabel="Log out" danger onConfirm={() => void signOut()} onClose={() => setLoggingOut(false)} />}
    </Screen>
  );
}

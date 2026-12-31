import { useState, type FormEvent, type ReactNode } from 'react';
import { authApi, userApi } from '../api';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ProfileFields, useProfileForm, type ProfileDraft } from '../components/ProfileForm';
import { useToast } from '../components/Toast';
import { Avatar, Button, Dialog, PageHead, Segmented, Stat, TextField } from '../components/ui';
import { useUpdateProfile, useUser } from '../hooks/useProfile';
import { useTheme, type ThemeMode } from '../theme';
import { formatWeight, label, longDate } from '../utils/format';
import { validators } from '../utils/validation';

function Block({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <section className="settings-block">
      <div className="settings-block__head">
        <span className="label">
          <span className="signal">{index} / </span>
          {title}
        </span>
      </div>
      <div className="settings-block__body">{children}</div>
    </section>
  );
}

function FieldGroup({ fields, cta = 'Save' }: { fields: (keyof ProfileDraft)[]; cta?: string }) {
  const user = useUser();
  const toast = useToast();
  const form = useProfileForm(user);
  const update = useUpdateProfile();
  const save = () => {
    const body = form.build(fields);
    if (body) update.mutate(body, { onSuccess: () => toast('Saved'), onError: (e) => toast(errorMessage(e), 'error') });
  };
  return (
    <div className="form">
      <ProfileFields form={form} fields={fields} />
      <Button variant="primary" style={{ justifySelf: 'start' }} loading={update.isPending} onClick={save}>
        {cta}
      </Button>
    </div>
  );
}

function Preferences() {
  const user = useUser();
  const toast = useToast();
  const update = useUpdateProfile();
  const { mode, setMode } = useTheme();
  const [minutes, setMinutes] = useState(String(user.preferences.dailyActivityGoalMinutes));
  const [rest, setRest] = useState(String(user.preferences.defaultRestSeconds));
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const m = Number(minutes);
    const r = Number(rest);
    if (!Number.isInteger(m) || m < 5 || m > 600) return setError('Daily goal must be between 5 and 600 minutes');
    if (!Number.isInteger(r) || r < 0 || r > 900) return setError('Rest must be between 0 and 900 seconds');
    setError(null);
    update.mutate({ preferences: { dailyActivityGoalMinutes: m, defaultRestSeconds: r } }, { onSuccess: () => toast('Preferences saved'), onError: (e) => toast(errorMessage(e), 'error') });
  };

  return (
    <div className="form">
      <div className="field">
        <span className="label">Appearance</span>
        <Segmented<ThemeMode>
          label="Theme"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'system', label: 'System' },
          ]}
        />
      </div>
      <div className="form-row">
        <TextField label="Daily activity goal" type="number" suffix="min" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        <TextField label="Default rest between sets" type="number" suffix="sec" value={rest} onChange={(e) => setRest(e.target.value)} />
      </div>
      {error && <p className="field__error">{error}</p>}
      <Button variant="primary" style={{ justifySelf: 'start' }} loading={update.isPending} onClick={save}>
        Save preferences
      </Button>
    </div>
  );
}

function ChangePassword() {
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const invalid = !current ? 'Enter your current password' : validators.password(next);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      await authApi.changePassword({ currentPassword: current, newPassword: next });
      toast('Password changed');
      setCurrent('');
      setNext('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form-row">
        <TextField label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <TextField label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} hint="8+ characters, a letter and a number" />
      </div>
      {error && <p className="field__error">{error}</p>}
      <Button type="submit" style={{ justifySelf: 'start' }} loading={busy}>
        Change password
      </Button>
    </form>
  );
}

function DangerZone() {
  const { signOut, clearSession } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!password) return setError('Enter your password to confirm');
    setBusy(true);
    try {
      await userApi.deleteAccount(password);
      toast('Your account has been deleted', 'info');
      await clearSession();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Button icon="logout" onClick={() => void signOut()}>
        Sign out
      </Button>
      <Button variant="danger" icon="trash" onClick={() => setOpen(true)}>
        Delete account
      </Button>
      {open && (
        <Dialog
          title="Delete your account?"
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="danger" loading={busy} onClick={() => void remove()}>
                Delete everything
              </Button>
            </>
          }
        >
          <p className="muted">This permanently deletes your profile, workouts, weight history, records and goals. It can't be undone.</p>
          <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => (setPassword(e.target.value), setError(null))} error={error} />
        </Dialog>
      )}
    </div>
  );
}

export function Profile() {
  const user = useUser();
  const unit = user.preferences.unit;

  return (
    <div className="page">
      <PageHead
        index="07"
        kicker={`Member since ${longDate(user.createdAt)}`}
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 20 }}>
            <Avatar name={user.name} size={72} />
            {user.name}
          </span>
        }
      />

      <section className="sheet cols-4">
        <div className="cell cell--tight">
          <Stat label="Weight" value={formatWeight(user.currentWeightKg, unit)} />
        </div>
        <div className="cell cell--tight">
          <Stat label="Target" value={formatWeight(user.targetWeightKg, unit)} />
        </div>
        <div className="cell cell--tight">
          <Stat label="BMI" value={user.bmi ?? '—'} sub={user.bmiCategory ? label(user.bmiCategory) : undefined} />
        </div>
        <div className="cell cell--tight">
          <Stat label="Level" value={<span style={{ fontSize: '0.7em' }}>{label(user.fitnessLevel)}</span>} />
        </div>
      </section>

      <div className="settings">
        <Block index="01" title="Profile">
          <FieldGroup fields={['name', 'dateOfBirth', 'gender', 'heightCm']} cta="Save profile" />
        </Block>
        <Block index="02" title="Body">
          <FieldGroup fields={['unit', 'currentWeight', 'targetWeight']} cta="Save body" />
        </Block>
        <Block index="03" title="Training">
          <FieldGroup fields={['fitnessLevel', 'fitnessGoals', 'preferredWorkoutType', 'weeklyWorkoutGoal']} cta="Save training" />
        </Block>
        <Block index="04" title="Preferences">
          <Preferences />
        </Block>
        <Block index="05" title="Password">
          <p className="muted">Signed in as {user.email}</p>
          <ChangePassword />
        </Block>
        <Block index="06" title="Account">
          <DangerZone />
        </Block>
      </div>
    </div>
  );
}

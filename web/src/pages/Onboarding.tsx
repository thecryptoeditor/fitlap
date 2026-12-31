import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Wordmark } from '../components/AppShell';
import { ProfileFields, useProfileForm, type ProfileDraft } from '../components/ProfileForm';
import { useToast } from '../components/Toast';
import { Button } from '../components/ui';
import { useUpdateProfile, useUser } from '../hooks/useProfile';
import { firstName } from '../utils/format';

const STEPS: { title: string; body: string; fields: (keyof ProfileDraft)[] }[] = [
  { title: 'About you', body: 'Used for your BMI and to tune the numbers you see.', fields: ['dateOfBirth', 'gender', 'heightCm'] },
  { title: 'Your body', body: 'Where you are now and where you want to be.', fields: ['unit', 'currentWeight', 'targetWeight'] },
  { title: 'Your training', body: 'How you like to train and how often.', fields: ['fitnessLevel', 'fitnessGoals', 'preferredWorkoutType', 'weeklyWorkoutGoal'] },
];

/** Shown once after sign-up. Every step can be skipped. */
export function Onboarding() {
  const user = useUser();
  const { signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const form = useProfileForm(user);
  const update = useUpdateProfile();
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  if (user.onboardingCompleted) return <Navigate to="/app" replace />;

  const next = async (skip = false) => {
    const payload = skip ? {} : form.build(current.fields);
    if (!payload) return;
    try {
      await update.mutateAsync(last ? { ...payload, onboardingCompleted: true } : payload);
      if (last) {
        toast(`You're all set, ${firstName(user.name)}.`);
        navigate('/app', { replace: true });
      } else setStep((s) => s + 1);
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <div className="onboard">
      <header className="onboard__top">
        <Wordmark />
        <Button variant="ghost" size="sm" onClick={() => (step ? setStep((s) => s - 1) : void signOut())}>
          {step ? 'Back' : 'Sign out'}
        </Button>
      </header>
      <div className="onboard__steps">
        {STEPS.map((s, i) => (
          <div key={s.title} className={`onboard__step${i === step ? ' is-on' : i < step ? ' is-done' : ''}`}>
            <span className="label">{String(i + 1).padStart(2, '0')}</span>
            <span>{s.title}</span>
          </div>
        ))}
      </div>
      <main className="onboard__body" key={step}>
        <span className="label">
          <span className="signal">
            Step {step + 1} of {STEPS.length} /{' '}
          </span>
          Welcome, {firstName(user.name)}
        </span>
        <h1 className="page-title">{current.title}</h1>
        <p className="muted" style={{ fontSize: 17 }}>
          {current.body}
        </p>
        <ProfileFields form={form} fields={current.fields} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button variant="primary" size="lg" arrow loading={update.isPending} onClick={() => void next()}>
            {last ? 'Finish' : 'Continue'}
          </Button>
          <Button variant="ghost" size="lg" disabled={update.isPending} onClick={() => void next(true)}>
            Skip for now
          </Button>
        </div>
      </main>
    </div>
  );
}

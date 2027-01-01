import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Brand } from '../components/Logo';
import { ProfileFields, useProfileForm, type ProfileDraft } from '../components/ProfileForm';
import { useToast } from '../components/Toast';
import { Button, Card, ProgressBar } from '../components/ui';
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
        void navigate('/app', { replace: true });
      } else setStep((s) => s + 1);
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <div className="onboard">
      <header className="row onboard__top">
        <Brand />
        <span className="grow" />
        <Button variant="ghost" size="sm" onClick={() => (step ? setStep((s) => s - 1) : void signOut())}>
          {step ? 'Back' : 'Sign out'}
        </Button>
      </header>
      <main className="onboard__body" key={step}>
        <div className="stack" style={{ gap: 8 }}>
          <span className="t-footnote w6 c2">
            Step {step + 1} of {STEPS.length}
          </span>
          <ProgressBar progress={((step + 1) / STEPS.length) * 100} height={6} label="Setup progress" />
        </div>
        <div className="stack" style={{ gap: 6 }}>
          <p className="t-subhead c2">Welcome, {firstName(user.name)}</p>
          <h1 className="t-large">{current.title}</h1>
          <p className="t-body c2">{current.body}</p>
        </div>
        <Card>
          <ProfileFields form={form} fields={current.fields} />
        </Card>
        <div className="stack">
          <Button block loading={update.isPending} onClick={() => void next()}>
            {last ? 'Finish' : 'Continue'}
          </Button>
          <Button variant="ghost" size="md" block disabled={update.isPending} onClick={() => void next(true)}>
            Skip for now
          </Button>
        </div>
      </main>
    </div>
  );
}

import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { authApi } from '../../api';
import { ApiError, errorMessage } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { LogoBadge } from '../../components/Logo';
import { useToast } from '../../components/Toast';
import { BackLink, Button, ProgressBar, TextField } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { passwordStrength, validators } from '../../utils/validation';

/** Centred card like the app's auth screens: logo, big title, a line of context, then the form. */
function AuthLayout({ title, subtitle, children, back }: { title: string; subtitle: string; children: ReactNode; back?: { to: string; label: string } }) {
  return (
    <div className="auth">
      <main className="auth__card">
        {back && <BackLink {...back} />}
        <div className="auth__top">
          <Link to="/" aria-label="fitlap home">
            <LogoBadge size={60} />
          </Link>
          <div className="stack" style={{ gap: 6 }}>
            <h1 className="t-large">{title}</h1>
            <p className="t-body c2">{subtitle}</p>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}

function FormError({ error }: { error: string | null }) {
  return error ? (
    <p className="t-footnote c-danger form-error" role="alert">
      {error}
    </p>
  ) : null;
}

export function Login() {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm({ email: '', password: '' }, { email: validators.email, password: validators.required('Password') });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.validate()) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(form.values.email.trim(), form.values.password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue your progress.">
      <form className="form" onSubmit={submit} noValidate>
        <TextField label="Email" icon="mail" type="email" autoComplete="email" placeholder="you@example.com" value={form.values.email} onChange={(e) => form.set('email', e.target.value)} error={form.errors.email} />
        <TextField label="Password" icon="lock" secureToggle autoComplete="current-password" placeholder="Your password" value={form.values.password} onChange={(e) => form.set('password', e.target.value)} error={form.errors.password} />
        <Link to="/forgot" className="t-subhead w6 c-primary" style={{ justifySelf: 'end' }}>
          Forgot password?
        </Link>
        <FormError error={error} />
        <Button type="submit" block loading={busy}>
          Log in
        </Button>
      </form>
      <p className="auth__foot">
        Don't have an account? <Link to="/register">Sign up</Link>
      </p>
    </AuthLayout>
  );
}

export function Register() {
  const { signUp } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm(
    { name: '', email: '', password: '' },
    { name: validators.required('Name'), email: validators.email, password: validators.password },
  );
  const strength = passwordStrength(form.values.password);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.validate()) return;
    setBusy(true);
    setError(null);
    try {
      await signUp(form.values.name.trim(), form.values.email.trim(), form.values.password);
    } catch (err) {
      if (err instanceof ApiError) form.setServerErrors(err.details);
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Start tracking workouts, weight and goals.">
      <form className="form" onSubmit={submit} noValidate>
        <TextField label="Name" icon="user" placeholder="Your name" autoComplete="name" value={form.values.name} onChange={(e) => form.set('name', e.target.value)} error={form.errors.name} maxLength={60} />
        <TextField label="Email" icon="mail" type="email" autoComplete="email" placeholder="you@example.com" value={form.values.email} onChange={(e) => form.set('email', e.target.value)} error={form.errors.email} />
        <TextField
          label="Password"
          icon="lock"
          secureToggle
          autoComplete="new-password"
          value={form.values.password}
          onChange={(e) => form.set('password', e.target.value)}
          error={form.errors.password}
          hint="At least 8 characters, with a letter and a number"
        />
        {form.values.password && <ProgressBar progress={strength * 25} height={6} tone={strength >= 3 ? 'success' : 'primary'} label="Password strength" />}
        <FormError error={error} />
        <Button type="submit" block loading={busy}>
          Create account
        </Button>
      </form>
      <p className="auth__foot">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}

export function Forgot() {
  const navigate = useNavigate();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const invalid = validators.email(email);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      const res = await authApi.forgotPassword(email.trim());
      toast(res.devResetCode ? `Dev reset code: ${res.devResetCode}` : 'Check your email for a reset code', 'info');
      void navigate(`/reset?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout back={{ to: '/login', label: 'Log in' }} title="Forgot password" subtitle="Enter your email and we'll send you a code to set a new password.">
      <form className="form" onSubmit={submit} noValidate>
        <TextField label="Email" icon="mail" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <Button type="submit" block loading={busy}>
          Send code
        </Button>
      </form>
    </AuthLayout>
  );
}

export function Reset() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm(
    { email: params.get('email') ?? '', code: '', newPassword: '' },
    { email: validators.email, code: validators.required('Code'), newPassword: validators.password },
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.validate()) return;
    setBusy(true);
    setError(null);
    try {
      await authApi.resetPassword({ email: form.values.email.trim(), code: form.values.code.trim(), newPassword: form.values.newPassword });
      toast('Password updated. Sign in with your new password.');
      void navigate('/login');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout back={{ to: '/forgot', label: 'Back' }} title="New password" subtitle="Enter the code we sent you and choose a new password.">
      <form className="form" onSubmit={submit} noValidate>
        <TextField label="Email" icon="mail" type="email" value={form.values.email} onChange={(e) => form.set('email', e.target.value)} error={form.errors.email} />
        <TextField label="Reset code" icon="lock" inputMode="numeric" autoComplete="one-time-code" value={form.values.code} onChange={(e) => form.set('code', e.target.value)} error={form.errors.code} />
        <TextField label="New password" secureToggle autoComplete="new-password" hint="At least 8 characters, with a letter and a number" value={form.values.newPassword} onChange={(e) => form.set('newPassword', e.target.value)} error={form.errors.newPassword} />
        <FormError error={error} />
        <Button type="submit" block loading={busy}>
          Update password
        </Button>
      </form>
    </AuthLayout>
  );
}

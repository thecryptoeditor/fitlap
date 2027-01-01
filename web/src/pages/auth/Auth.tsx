import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { authApi } from '../../api';
import { ApiError, errorMessage } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { Wordmark } from '../../components/AppShell';
import { useToast } from '../../components/Toast';
import { Button, Meter, TextField } from '../../components/ui';
import { useForm } from '../../hooks/useForm';
import { passwordStrength, validators } from '../../utils/validation';

function AuthLayout({ kicker, title, children, quote }: { kicker: string; title: string; children: ReactNode; quote: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth__art">
        <Link to="/">
          <Wordmark />
        </Link>
        <p className="auth__quote">{quote}</p>
        <span className="label" style={{ color: 'inherit', opacity: 0.6 }}>
          Personal training log
        </span>
      </aside>
      <main className="auth__panel">
        <div className="auth__form">
          <span className="label">
            <span className="signal">— </span>
            {kicker}
          </span>
          <h1>{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}

function FormError({ error }: { error: string | null }) {
  return error ? (
    <p className="field__error" role="alert">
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
    <AuthLayout
      kicker="Sign in"
      title="Welcome back."
      quote={
        <>
          Pick up
          <br />
          where you <em>left off.</em>
        </>
      }
    >
      <form className="form" onSubmit={submit} noValidate>
        <TextField label="Email" type="email" autoComplete="email" value={form.values.email} onChange={(e) => form.set('email', e.target.value)} error={form.errors.email} />
        <TextField label="Password" type="password" autoComplete="current-password" value={form.values.password} onChange={(e) => form.set('password', e.target.value)} error={form.errors.password} />
        <FormError error={error} />
        <Button type="submit" variant="primary" size="lg" block arrow loading={busy}>
          Sign in
        </Button>
      </form>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/forgot" className="link">
          Forgot password?
        </Link>
        <span className="muted">
          New here?{' '}
          <Link to="/register" className="link">
            Create an account
          </Link>
        </span>
      </div>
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
    <AuthLayout
      kicker="Create account"
      title="Start your first lap."
      quote={
        <>
          Every rep,
          <br />
          on the <em>record.</em>
        </>
      }
    >
      <form className="form" onSubmit={submit} noValidate>
        <TextField label="Name" autoComplete="name" value={form.values.name} onChange={(e) => form.set('name', e.target.value)} error={form.errors.name} maxLength={60} />
        <TextField label="Email" type="email" autoComplete="email" value={form.values.email} onChange={(e) => form.set('email', e.target.value)} error={form.errors.email} />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          value={form.values.password}
          onChange={(e) => form.set('password', e.target.value)}
          error={form.errors.password}
          hint="At least 8 characters, with a letter and a number"
        />
        {form.values.password && <Meter percent={strength * 25} ok={strength >= 3} label="Password strength" />}
        <FormError error={error} />
        <Button type="submit" variant="primary" size="lg" block arrow loading={busy}>
          Create account
        </Button>
      </form>
      <span className="muted">
        Already have an account?{' '}
        <Link to="/login" className="link">
          Sign in
        </Link>
      </span>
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
      navigate(`/reset?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      kicker="Reset password"
      title="Forgot it? Happens."
      quote={
        <>
          Rest day
          <br />
          for your <em>memory.</em>
        </>
      }
    >
      <p className="muted">Enter your email and we'll send you a code to set a new password.</p>
      <form className="form" onSubmit={submit} noValidate>
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <Button type="submit" variant="primary" size="lg" block arrow loading={busy}>
          Send code
        </Button>
      </form>
      <Link to="/login" className="link" style={{ justifySelf: 'start' }}>
        Back to sign in
      </Link>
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
      navigate('/login');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      kicker="New password"
      title="Set a new password."
      quote={
        <>
          Back
          <br />
          <em>on track.</em>
        </>
      }
    >
      <form className="form" onSubmit={submit} noValidate>
        <TextField label="Email" type="email" value={form.values.email} onChange={(e) => form.set('email', e.target.value)} error={form.errors.email} />
        <TextField label="Reset code" inputMode="numeric" autoComplete="one-time-code" value={form.values.code} onChange={(e) => form.set('code', e.target.value)} error={form.errors.code} />
        <TextField label="New password" type="password" autoComplete="new-password" value={form.values.newPassword} onChange={(e) => form.set('newPassword', e.target.value)} error={form.errors.newPassword} />
        <FormError error={error} />
        <Button type="submit" variant="primary" size="lg" block arrow loading={busy}>
          Update password
        </Button>
      </form>
    </AuthLayout>
  );
}

import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { authApi } from '../../api';
import { errorMessage } from '../../api/client';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { Button, Card, Screen, TextField } from '../../components/ui';
import { validators } from '../../utils/validation';

export function ChangePassword() {
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof values, v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!values.current) errs.current = 'Enter your current password';
    const weak = validators.password(values.next);
    if (weak) errs.next = weak;
    if (values.confirm !== values.next) errs.confirm = "Passwords don't match";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await authApi.changePassword({ currentPassword: values.current, newPassword: values.next });
      toast('Password updated');
      void navigate('/app/profile');
    } catch (err) {
      setErrors({ current: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back={{ to: '/app/profile', label: 'Profile' }} title="Change password">
      <div className="ws">
        <aside className="ws__side">
          <Card className="stack" style={{ gap: 12 }}>
            <span className="icon-chip icon-chip--info">
              <Icon name="lock" size={20} strokeWidth={2} />
            </span>
            <h2 className="t-headline">A good password</h2>
            <ul className="tips">
              <li>At least 8 characters, with a letter and a number</li>
              <li>Not one you use on other sites</li>
              <li>A short phrase is easier to remember than random letters</li>
            </ul>
          </Card>
        </aside>
        <div className="ws__main">
          <Card>
            <form className="form" onSubmit={submit} noValidate>
              <TextField label="Current password" secureToggle autoComplete="current-password" value={values.current} onChange={(e) => set('current', e.target.value)} error={errors.current} />
              <TextField
                label="New password"
                secureToggle
                autoComplete="new-password"
                value={values.next}
                onChange={(e) => set('next', e.target.value)}
                error={errors.next}
                hint="At least 8 characters with a letter and a number"
              />
              <TextField label="Confirm new password" secureToggle autoComplete="new-password" value={values.confirm} onChange={(e) => set('confirm', e.target.value)} error={errors.confirm} />
              <Button type="submit" block loading={busy}>
                Update password
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </Screen>
  );
}

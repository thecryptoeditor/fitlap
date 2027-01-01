import { useState } from 'react';
import { userApi } from '../../api';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { Button, Card, Confirm, Screen, TextField } from '../../components/ui';

export function DeleteAccount() {
  const { clearSession } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await userApi.deleteAccount(password);
      toast('Your account has been deleted', 'info');
      await clearSession();
    } catch (e) {
      setConfirming(false);
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Screen narrow back={{ to: '/app/profile', label: 'Profile' }} title="Delete account">
      <Card className="stack" style={{ gap: 14, justifyItems: 'center', textAlign: 'center' }}>
        <span className="state__icon state__icon--danger" style={{ marginBottom: 0 }}>
          <Icon name="alert" size={28} strokeWidth={1.9} />
        </span>
        <h2 className="t-headline">This can't be undone</h2>
        <p className="t-subhead c2">Deleting your account permanently removes your profile, workouts, weight history, records and goals.</p>
      </Card>
      <Card className="form">
        <TextField label="Confirm with your password" secureToggle autoComplete="current-password" value={password} onChange={(e) => (setPassword(e.target.value), setError(null))} error={error} />
        <Button variant="danger" block disabled={!password} onClick={() => setConfirming(true)}>
          Delete my account
        </Button>
      </Card>
      {confirming && <Confirm title="Delete your account?" message="Everything will be deleted for good." confirmLabel="Delete" danger busy={busy} onConfirm={() => void remove()} onClose={() => setConfirming(false)} />}
    </Screen>
  );
}

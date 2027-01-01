import { useNavigate } from 'react-router';
import { errorMessage } from '../../api/client';
import { ProfileFields, useProfileForm } from '../../components/ProfileForm';
import { useToast } from '../../components/Toast';
import { Button, Card, Screen } from '../../components/ui';
import { useUpdateProfile, useUser } from '../../hooks/useProfile';

export function EditProfile() {
  const user = useUser();
  const toast = useToast();
  const navigate = useNavigate();
  const form = useProfileForm(user);
  const update = useUpdateProfile();

  const save = () => {
    const body = form.build(['name', 'dateOfBirth', 'gender', 'heightCm', 'unit', 'currentWeight', 'targetWeight', 'fitnessLevel', 'fitnessGoals', 'preferredWorkoutType', 'weeklyWorkoutGoal']);
    if (!body) return toast('Please fix the highlighted fields', 'error');
    update.mutate(body, {
      onSuccess: () => {
        toast('Profile updated');
        void navigate('/app/profile');
      },
      onError: (e) => toast(errorMessage(e), 'error'),
    });
  };

  return (
    <Screen narrow back={{ to: '/app/profile', label: 'Profile' }} title="Edit profile">
      <Card className="stack" style={{ gap: 16 }}>
        <h2 className="t-headline">Personal</h2>
        <ProfileFields form={form} fields={['name', 'dateOfBirth', 'gender', 'heightCm']} />
      </Card>
      <Card className="stack" style={{ gap: 16 }}>
        <h2 className="t-headline">Body</h2>
        <ProfileFields form={form} fields={['unit', 'currentWeight', 'targetWeight']} />
      </Card>
      <Card className="stack" style={{ gap: 16 }}>
        <h2 className="t-headline">Fitness</h2>
        <ProfileFields form={form} fields={['fitnessLevel', 'fitnessGoals', 'preferredWorkoutType', 'weeklyWorkoutGoal']} />
      </Card>
      <div className="sticky-footer">
        <Button block loading={update.isPending} onClick={save}>
          Save changes
        </Button>
      </div>
    </Screen>
  );
}

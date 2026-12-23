import React from 'react';
import { BodyFields, FitnessFields, PersonalFields } from '../../components/profile/ProfileFields';
import { AppText, Button, Card, Screen, useToast } from '../../components/ui';
import { useUpdateProfile, useUser } from '../../hooks/useProfile';
import { useProfileDraft } from '../../hooks/useProfileDraft';
import type { RootScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';

export function EditProfileScreen({ navigation }: RootScreenProps<'EditProfile'>) {
  const user = useUser();
  const api = useProfileDraft(user);
  const update = useUpdateProfile();
  const toast = useToast();

  const save = async () => {
    const payload = api.build(['name', 'dateOfBirth', 'gender', 'heightCm', 'unit', 'currentWeight', 'targetWeight', 'fitnessLevel', 'fitnessGoals', 'preferredWorkoutType', 'weeklyWorkoutGoal']);
    if (!payload) return toast('Please fix the highlighted fields', 'error');
    try {
      await update.mutateAsync(payload);
      toast('Profile saved');
      navigation.goBack();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <Screen underHeader keyboard footer={<Button title="Save changes" onPress={save} loading={update.isPending} />}>
      <Section title="Personal">
        <PersonalFields api={api} showName />
      </Section>
      <Section title="Body">
        <BodyFields api={api} />
      </Section>
      <Section title="Fitness">
        <FitnessFields api={api} />
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card style={{ gap: 16 }}>
      <AppText variant="headline">{title}</AppText>
      {children}
    </Card>
  );
}

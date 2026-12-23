import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { BodyFields, FitnessFields, PersonalFields } from '../../components/profile/ProfileFields';
import { AppText, Button, ProgressBar, Screen, useToast } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useUpdateProfile, useUser } from '../../hooks/useProfile';
import { useProfileDraft, type ProfileDraft } from '../../hooks/useProfileDraft';
import { errorMessage } from '../../services/api/client';
import { firstName } from '../../utils/format';

const STEPS: { title: string; subtitle: string; fields: (keyof ProfileDraft)[] }[] = [
  { title: 'About you', subtitle: 'This helps us calculate your BMI and personalise your plan.', fields: ['dateOfBirth', 'gender', 'heightCm'] },
  { title: 'Your body', subtitle: 'Set where you are and where you want to be.', fields: ['unit', 'currentWeight', 'targetWeight'] },
  { title: 'Your training', subtitle: 'Tell us how you like to train.', fields: ['fitnessLevel', 'fitnessGoals', 'preferredWorkoutType', 'weeklyWorkoutGoal'] },
];

/** Shown once after registration (until onboardingCompleted is true). Every step is skippable. */
export function OnboardingScreen() {
  const user = useUser();
  const { signOut } = useAuth();
  const toast = useToast();
  const api = useProfileDraft(user);
  const update = useUpdateProfile();
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  const next = async (skip = false) => {
    const payload = skip ? {} : api.build(current.fields);
    if (!payload) return;
    try {
      await update.mutateAsync(last ? { ...payload, onboardingCompleted: true } : payload);
      if (last) toast(`You're all set, ${firstName(user.name)}!`);
      else setStep((s) => s + 1);
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <Screen
      keyboard
      footer={
        <View style={styles.footer}>
          <Button title={last ? 'Finish' : 'Continue'} onPress={() => next()} loading={update.isPending} />
          <Button title="Skip for now" variant="ghost" size="md" onPress={() => next(true)} disabled={update.isPending} />
        </View>
      }
    >
      <View style={styles.top}>
        {step > 0 ? (
          <Pressable onPress={() => setStep((s) => s - 1)} hitSlop={10}>
            <AppText variant="subhead" weight="600" color="primary">
              Back
            </AppText>
          </Pressable>
        ) : (
          <Pressable onPress={signOut} hitSlop={10}>
            <AppText variant="subhead" weight="600" color="textSecondary">
              Log out
            </AppText>
          </Pressable>
        )}
        <AppText variant="footnote" color="textTertiary">
          Step {step + 1} of {STEPS.length}
        </AppText>
      </View>
      <ProgressBar progress={((step + 1) / STEPS.length) * 100} height={6} />

      <Animated.View key={step} entering={FadeInRight.duration(300)} exiting={FadeOutLeft.duration(200)} style={styles.body}>
        <View style={styles.heading}>
          <AppText variant="largeTitle">{current.title}</AppText>
          <AppText variant="callout" color="textSecondary">
            {current.subtitle}
          </AppText>
        </View>
        {step === 0 && <PersonalFields api={api} />}
        {step === 1 && <BodyFields api={api} />}
        {step === 2 && <FitnessFields api={api} />}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  body: { gap: 24 },
  heading: { gap: 6 },
  footer: { gap: 4 },
});

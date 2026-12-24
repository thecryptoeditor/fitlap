import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ExerciseSummary } from '../types/api';

/** What the exercise picker hands back to the screen that opened it. */
export type PickedExercise = Pick<ExerciseSummary, 'id' | 'name' | 'category' | 'type' | 'recommendedSets' | 'recommendedReps' | 'restSeconds'>;
export type PickerTarget = 'WorkoutEditor' | 'Session';

export type TabParamList = {
  HomeTab: undefined;
  ExercisesTab: undefined;
  WorkoutTab: undefined;
  ProgressTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  // Auth
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: { email?: string } | undefined;
  ResetPassword: { email: string; devCode?: string };
  // Onboarding
  Onboarding: undefined;
  // Main app
  Main: NavigatorScreenParams<TabParamList> | undefined;
  ExerciseDetail: { id: string; name?: string };
  ExerciseFilters: undefined;
  EditProfile: undefined;
  Preferences: undefined;
  ChangePassword: undefined;
  DeleteAccount: undefined;
  // Workouts
  WorkoutEditor: { id?: string; picked?: PickedExercise[] } | undefined;
  ExercisePicker: { target: PickerTarget };
  /** Live session (in progress), editor for a completed one, or — without id — logging a past workout. */
  Session: { id?: string; picked?: PickedExercise[] } | undefined;
  SessionDetail: { id: string };
  WorkoutHistory: undefined;
  // Weight
  WeightEntry: { id?: string } | undefined;
  WeightHistory: undefined;
};

export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}

import type { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ExerciseSummary, GoalType } from '../types/api';

/** What the exercise picker hands back to the screen that opened it. */
export type PickedExercise = Pick<ExerciseSummary, 'id' | 'name' | 'category' | 'type' | 'recommendedSets' | 'recommendedReps' | 'restSeconds'>;
export type PickerTarget = 'WorkoutEditor' | 'Session' | 'GoalEditor';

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
  /** `single` picks one exercise (goals); otherwise multi-select. */
  ExercisePicker: { target: PickerTarget; single?: boolean };
  /** Live session (in progress), editor for a completed one, or — without id — logging a past workout. */
  Session: { id?: string; picked?: PickedExercise[] } | undefined;
  /** justFinished shows the celebration card right after completing a workout. */
  SessionDetail: { id: string; justFinished?: boolean };
  WorkoutHistory: undefined;
  // Weight
  WeightEntry: { id?: string } | undefined;
  WeightHistory: undefined;
  // Progress (Phase 3)
  ExerciseProgress: { id: string; name?: string };
  RecordHistory: undefined;
  GoalEditor: { id?: string; type?: GoalType; picked?: PickedExercise[] } | undefined;
  Calendar: undefined;
};

export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  NativeBottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}

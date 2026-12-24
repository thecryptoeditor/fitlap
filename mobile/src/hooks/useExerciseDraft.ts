import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActionSheetIOS } from 'react-native';
import { emptySet, nextSet } from '../components/workout/setFields';
import type { PickedExercise } from '../navigation/types';
import type { ExerciseCategory, ExerciseType, PerformedSet } from '../types/api';

/** One exercise being edited in a session or plan. `key` is stable for React lists. */
export interface DraftExercise {
  key: string;
  exerciseId: string;
  name: string;
  category: ExerciseCategory;
  type: ExerciseType;
  restSeconds: number | null;
  sets: PerformedSet[];
  notes: string;
}

let keySeq = 0;
export const draftKey = () => `d${Date.now().toString(36)}${(keySeq++).toString(36)}`;

/** "8-12" → 8, "30 sec" → null: a sensible starting rep count from the library's recommendation. */
function repsHint(recommended: string): number | null {
  const n = parseInt(recommended, 10);
  return Number.isFinite(n) && !/sec|min|km|m\b/i.test(recommended) ? n : null;
}

export function draftFromPicked(p: PickedExercise, completed = false): DraftExercise {
  const reps = p.type === 'cardio' ? null : repsHint(p.recommendedReps);
  const count = Math.max(1, Math.min(p.recommendedSets || 3, 10));
  return {
    key: draftKey(),
    exerciseId: p.id,
    name: p.name,
    category: p.category,
    type: p.type,
    restSeconds: p.restSeconds ?? null,
    notes: '',
    sets: Array.from({ length: count }, () => ({ ...emptySet(p.restSeconds ?? null, completed), reps })),
  };
}

/**
 * State + actions for an editable list of exercises with sets.
 * `onChange` fires after every user edit (used for autosave).
 */
export function useExerciseDraft(initial: () => DraftExercise[], onChange?: () => void) {
  const [items, setItems] = useState<DraftExercise[]>(initial);
  const changed = useRef(onChange);
  useLayoutEffect(() => {
    changed.current = onChange;
  });

  const update = useCallback((fn: (prev: DraftExercise[]) => DraftExercise[]) => {
    setItems(fn);
    changed.current?.();
  }, []);

  const patchItem = useCallback(
    (key: string, fn: (e: DraftExercise) => DraftExercise) => update((prev) => prev.map((e) => (e.key === key ? fn(e) : e))),
    [update],
  );

  const actions = {
    add: (list: DraftExercise[]) => update((prev) => [...prev, ...list]),
    remove: (key: string) => update((prev) => prev.filter((e) => e.key !== key)),
    move: (key: string, dir: -1 | 1) =>
      update((prev) => {
        const i = prev.findIndex((e) => e.key === key);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= prev.length) return prev;
        const next = [...prev];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      }),
    setSet: (key: string, index: number, set: PerformedSet) => patchItem(key, (e) => ({ ...e, sets: e.sets.map((s, i) => (i === index ? set : s)) })),
    toggleSet: (key: string, index: number) =>
      patchItem(key, (e) => ({ ...e, sets: e.sets.map((s, i) => (i === index ? { ...s, completed: !s.completed } : s)) })),
    addSet: (key: string, completed = false) => patchItem(key, (e) => ({ ...e, sets: [...e.sets, nextSet(e.sets, e.restSeconds, completed)] })),
    removeSet: (key: string, index: number) => patchItem(key, (e) => ({ ...e, sets: e.sets.filter((_, i) => i !== index) })),
    setNotes: (key: string, notes: string) => patchItem(key, (e) => ({ ...e, notes })),
  };

  /** iOS action sheet with reorder / remove / details for one exercise. */
  const navigation = useNavigation();
  const showMenu = (e: DraftExercise) => {
    const index = items.findIndex((x) => x.key === e.key);
    const options = ['View exercise', 'Move up', 'Move down', 'Remove exercise', 'Cancel'];
    ActionSheetIOS.showActionSheetWithOptions(
      { title: e.name, options, destructiveButtonIndex: 3, cancelButtonIndex: 4, disabledButtonIndices: [index === 0 ? 1 : -1, index === items.length - 1 ? 2 : -1].filter((n) => n >= 0) },
      (choice) => {
        if (choice === 0) navigation.navigate('ExerciseDetail', { id: e.exerciseId, name: e.name });
        if (choice === 1) actions.move(e.key, -1);
        if (choice === 2) actions.move(e.key, 1);
        if (choice === 3) actions.remove(e.key);
      },
    );
  };

  return { items, setItems, actions, showMenu };
}

/**
 * Consumes exercises handed back by the ExercisePicker (via route params) exactly once,
 * then clears the param so they are not re-added on re-render.
 */
export function usePickedExercises(picked: PickedExercise[] | undefined, onPicked: (list: PickedExercise[]) => void) {
  const navigation = useNavigation();
  const handler = useRef(onPicked);
  useLayoutEffect(() => {
    handler.current = onPicked;
  });
  useEffect(() => {
    if (!picked?.length) return;
    handler.current(picked);
    navigation.setParams({ picked: undefined } as never);
  }, [picked, navigation]);
}

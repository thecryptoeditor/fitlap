import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ExerciseCategory, ExerciseSummary, ExerciseType, PerformedSet } from '../api/types';
import { emptySet, nextSet } from '../components/workout/setFields';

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

export function draftFromExercise(p: ExerciseSummary, completed = false): DraftExercise {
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

/** State and actions for an editable list of exercises with sets. `onChange` fires after every edit. */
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

  const patch = (key: string, fn: (e: DraftExercise) => DraftExercise) => update((prev) => prev.map((e) => (e.key === key ? fn(e) : e)));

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
    setSet: (key: string, index: number, set: PerformedSet) => patch(key, (e) => ({ ...e, sets: e.sets.map((s, i) => (i === index ? set : s)) })),
    toggleSet: (key: string, index: number) => patch(key, (e) => ({ ...e, sets: e.sets.map((s, i) => (i === index ? { ...s, completed: !s.completed } : s)) })),
    addSet: (key: string, completed = false) => patch(key, (e) => ({ ...e, sets: [...e.sets, nextSet(e.sets, e.restSeconds, completed)] })),
    removeSet: (key: string, index: number) => patch(key, (e) => ({ ...e, sets: e.sets.filter((_, i) => i !== index) })),
    setNotes: (key: string, notes: string) => patch(key, (e) => ({ ...e, notes })),
  };

  return { items, actions };
}

import { useState } from 'react';
import { DIFFICULTIES, FITNESS_GOALS, GENDERS, WORKOUT_TYPES, type Difficulty, type FitnessGoal, type Gender, type ProfileUpdate, type User, type WeightUnit, type WorkoutType } from '../api/types';
import { kgToUnit, label, parseDecimal, round, unitToKg } from '../utils/format';
import { Segmented, Select, TextField } from './ui';

export interface ProfileDraft {
  name: string;
  dateOfBirth: string;
  gender: Gender | '';
  heightCm: string;
  unit: WeightUnit;
  currentWeight: string;
  targetWeight: string;
  fitnessLevel: Difficulty;
  fitnessGoals: FitnessGoal[];
  preferredWorkoutType: WorkoutType;
  weeklyWorkoutGoal: string;
}

type Key = keyof ProfileDraft;

const toInput = (kg: number | null, unit: WeightUnit) => (kg == null ? '' : String(round(kgToUnit(kg, unit), 1)));

function fromUser(u: User): ProfileDraft {
  const unit = u.preferences.unit;
  return {
    name: u.name,
    dateOfBirth: u.dateOfBirth ? u.dateOfBirth.slice(0, 10) : '',
    gender: u.gender ?? '',
    heightCm: u.heightCm == null ? '' : String(u.heightCm),
    unit,
    currentWeight: toInput(u.currentWeightKg, unit),
    targetWeight: toInput(u.targetWeightKg, unit),
    fitnessLevel: u.fitnessLevel,
    fitnessGoals: u.fitnessGoals,
    preferredWorkoutType: u.preferredWorkoutType,
    weeklyWorkoutGoal: String(u.preferences.weeklyWorkoutGoal),
  };
}

/** Form state for profile fields, with unit conversion and validation that matches the API. */
export function useProfileForm(user: User) {
  const [values, setValues] = useState<ProfileDraft>(() => fromUser(user));
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});

  const set = <K extends Key>(key: K, value: ProfileDraft[K]) => {
    setValues((v) => {
      // Switching units converts what's already typed, so 80 kg doesn't become 80 lbs.
      if (key === 'unit' && value !== v.unit) {
        const conv = (t: string) => {
          const n = parseDecimal(t);
          return n == null ? t : String(round(kgToUnit(unitToKg(n, v.unit), value as WeightUnit), 1));
        };
        return { ...v, unit: value as WeightUnit, currentWeight: conv(v.currentWeight), targetWeight: conv(v.targetWeight) };
      }
      return { ...v, [key]: value };
    });
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  /** Builds an API payload for the given fields, or returns null and shows errors. */
  const build = (fields: Key[]): ProfileUpdate | null => {
    const out: ProfileUpdate = {};
    const errs: Partial<Record<Key, string>> = {};
    const weight = (key: 'currentWeight' | 'targetWeight') => {
      const n = parseDecimal(values[key]);
      if (n == null) return null;
      const kg = unitToKg(n, values.unit);
      if (kg < 20 || kg > 500) errs[key] = `Enter a weight between ${round(kgToUnit(20, values.unit), 0)} and ${round(kgToUnit(500, values.unit), 0)} ${values.unit}`;
      return round(kg, 2);
    };
    for (const f of fields) {
      if (f === 'name') {
        if (!values.name.trim()) errs.name = 'Name is required';
        else out.name = values.name.trim();
      }
      if (f === 'dateOfBirth') {
        if (values.dateOfBirth && new Date(values.dateOfBirth) >= new Date()) errs.dateOfBirth = 'Date of birth must be in the past';
        out.dateOfBirth = values.dateOfBirth || null;
      }
      if (f === 'gender') out.gender = values.gender || null;
      if (f === 'heightCm') {
        const h = parseDecimal(values.heightCm);
        if (h != null && (h < 50 || h > 272)) errs.heightCm = 'Height must be between 50 and 272 cm';
        out.heightCm = h;
      }
      if (f === 'unit') out.preferences = { ...out.preferences, unit: values.unit };
      if (f === 'currentWeight') {
        const kg = weight('currentWeight');
        if (kg != null) out.currentWeightKg = kg;
      }
      if (f === 'targetWeight') out.targetWeightKg = weight('targetWeight');
      if (f === 'fitnessLevel') out.fitnessLevel = values.fitnessLevel;
      if (f === 'fitnessGoals') out.fitnessGoals = values.fitnessGoals;
      if (f === 'preferredWorkoutType') out.preferredWorkoutType = values.preferredWorkoutType;
      if (f === 'weeklyWorkoutGoal') {
        const n = Number(values.weeklyWorkoutGoal);
        if (!Number.isInteger(n) || n < 1 || n > 14) errs.weeklyWorkoutGoal = 'Pick between 1 and 14';
        else out.preferences = { ...out.preferences, weeklyWorkoutGoal: n };
      }
    }
    setErrors(errs);
    return Object.keys(errs).length ? null : out;
  };

  return { values, errors, set, build };
}

type Form = ReturnType<typeof useProfileForm>;

/** Renders the requested profile fields from a useProfileForm instance. */
export function ProfileFields({ form, fields }: { form: Form; fields: Key[] }) {
  const { values: v, errors: e, set } = form;
  const has = (k: Key) => fields.includes(k);
  return (
    <div className="form">
      {has('name') && <TextField label="Name" value={v.name} onChange={(x) => set('name', x.target.value)} error={e.name} maxLength={80} />}
      {(has('dateOfBirth') || has('gender')) && (
        <div className="form-row">
          {has('dateOfBirth') && <TextField label="Date of birth" type="date" value={v.dateOfBirth} max={new Date().toISOString().slice(0, 10)} onChange={(x) => set('dateOfBirth', x.target.value)} error={e.dateOfBirth} />}
          {has('gender') && (
            <Select label="Gender" value={v.gender} onChange={(x) => set('gender', x.target.value as Gender | '')} options={[{ value: '', label: 'Not set' }, ...GENDERS.map((g) => ({ value: g, label: label(g) }))]} />
          )}
        </div>
      )}
      {has('heightCm') && <TextField label="Height" inputMode="decimal" suffix="cm" value={v.heightCm} onChange={(x) => set('heightCm', x.target.value)} error={e.heightCm} />}
      {has('unit') && (
        <div className="field">
          <span className="label">Weight unit</span>
          <Segmented label="Weight unit" value={v.unit} onChange={(u) => set('unit', u)} options={[{ value: 'kg', label: 'Kilograms' }, { value: 'lbs', label: 'Pounds' }]} />
        </div>
      )}
      {(has('currentWeight') || has('targetWeight')) && (
        <div className="form-row">
          {has('currentWeight') && <TextField label="Current weight" inputMode="decimal" suffix={v.unit} value={v.currentWeight} onChange={(x) => set('currentWeight', x.target.value)} error={e.currentWeight} />}
          {has('targetWeight') && <TextField label="Target weight" inputMode="decimal" suffix={v.unit} value={v.targetWeight} onChange={(x) => set('targetWeight', x.target.value)} error={e.targetWeight} />}
        </div>
      )}
      {has('fitnessLevel') && (
        <div className="field">
          <span className="label">Experience</span>
          <Segmented label="Experience" value={v.fitnessLevel} onChange={(x) => set('fitnessLevel', x)} options={DIFFICULTIES.map((d) => ({ value: d, label: label(d) }))} />
        </div>
      )}
      {has('fitnessGoals') && (
        <div className="field">
          <span className="label">What are you training for?</span>
          <div className="chips">
            {FITNESS_GOALS.map((g) => {
              const on = v.fitnessGoals.includes(g);
              return (
                <button key={g} type="button" className="chip" aria-pressed={on} onClick={() => set('fitnessGoals', on ? v.fitnessGoals.filter((x) => x !== g) : [...v.fitnessGoals, g])}>
                  {label(g)}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {(has('preferredWorkoutType') || has('weeklyWorkoutGoal')) && (
        <div className="form-row">
          {has('preferredWorkoutType') && (
            <Select label="Favourite kind of training" value={v.preferredWorkoutType} onChange={(x) => set('preferredWorkoutType', x.target.value as WorkoutType)} options={WORKOUT_TYPES.map((t) => ({ value: t, label: label(t) }))} />
          )}
          {has('weeklyWorkoutGoal') && <TextField label="Workouts per week" type="number" min={1} max={14} value={v.weeklyWorkoutGoal} onChange={(x) => set('weeklyWorkoutGoal', x.target.value)} error={e.weeklyWorkoutGoal} />}
        </div>
      )}
    </div>
  );
}

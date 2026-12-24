import { describe, expect, it } from '@jest/globals';
import { niceScale } from '../src/components/charts/chartUtils';
import { deadlineText, goalValue } from '../src/utils/goals';
import { recordValue } from '../src/utils/records';
import { passwordStrength, validators } from '../src/utils/validation';

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
};

describe('goals', () => {
  it('formats goal values in the right unit', () => {
    expect(goalValue('target_weight', 75, 'kg')).toBe('75 kg');
    expect(goalValue('exercise_strength', 100, 'lbs')).toBe('220.5 lbs');
    expect(goalValue('weekly_workouts', 1, 'kg')).toBe('1 workout');
    expect(goalValue('weekly_workouts', 4, 'kg')).toBe('4 workouts');
    expect(goalValue('daily_activity', 30, 'kg')).toBe('30 min');
    expect(goalValue('exercise_reps', null, 'kg')).toBe('—');
  });

  it('describes deadlines only for active goals', () => {
    expect(deadlineText({ deadline: null, status: 'active' })).toBeNull();
    expect(deadlineText({ deadline: inDays(0), status: 'active' })).toBe('Due today');
    expect(deadlineText({ deadline: inDays(1), status: 'active' })).toBe('1 day left');
    expect(deadlineText({ deadline: inDays(12), status: 'active' })).toBe('12 days left');
    expect(deadlineText({ deadline: inDays(-3), status: 'active' })).toBe('3 days overdue');
    expect(deadlineText({ deadline: inDays(-3), status: 'completed' })).toBeNull();
  });
});

describe('records', () => {
  it('formats each record type', () => {
    expect(recordValue('max_reps', 20, 'kg')).toBe('20 reps');
    expect(recordValue('max_weight', 100, 'kg')).toBe('100.0 kg');
    expect(recordValue('estimated_1rm', 112.5, 'kg')).toBe('112.5 kg');
    expect(recordValue('max_volume', 12_450, 'kg')).toBe('12.5k kg');
  });
});

describe('chart scale', () => {
  it('produces round ticks that cover the data', () => {
    const s = niceScale(71.3, 78.9);
    expect(s.min).toBeLessThanOrEqual(71.3);
    expect(s.max).toBeGreaterThanOrEqual(78.9);
    expect(s.ticks[0]).toBe(s.min);
    expect(s.ticks[s.ticks.length - 1]).toBe(s.max);
    const steps = s.ticks.slice(1).map((t, i) => Math.round((t - s.ticks[i]) * 1000) / 1000);
    expect(new Set(steps).size).toBe(1);
  });

  it('pads a flat series so the line is not on the edge', () => {
    const s = niceScale(80, 80);
    expect(s.min).toBeLessThan(80);
    expect(s.max).toBeGreaterThan(80);
  });
});

describe('validation', () => {
  it('mirrors the backend password and email rules', () => {
    expect(validators.email('me@example.com')).toBeNull();
    expect(validators.email('nope')).not.toBeNull();
    expect(validators.password('short1')).toBe('At least 8 characters');
    expect(validators.password('longpassword')).toBe('Must contain a number');
    expect(validators.password('Passw0rd')).toBeNull();
    expect(validators.range('Age', 13, 100)(12)).toBe('Age must be between 13 and 100');
    expect(passwordStrength('Passw0rd!Long')).toBe(4);
  });
});

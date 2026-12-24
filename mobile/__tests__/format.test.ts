import { describe, expect, it } from '@jest/globals';
import { cmToFeetInches, formatClock, formatDuration, formatVolume, formatWeight, formatWeightDelta, humanize, initials, kgToUnit, parseDecimal, relativeDay, unitToKg } from '../src/utils/format';

describe('weight units', () => {
  it('round-trips kg and lbs', () => {
    expect(kgToUnit(100, 'kg')).toBe(100);
    expect(kgToUnit(100, 'lbs')).toBeCloseTo(220.462, 2);
    expect(unitToKg(kgToUnit(72.5, 'lbs'), 'lbs')).toBeCloseTo(72.5, 6);
  });

  it('formats weights and deltas', () => {
    expect(formatWeight(72.44, 'kg')).toBe('72.4 kg');
    expect(formatWeight(null, 'kg')).toBe('—');
    expect(formatWeightDelta(1.25, 'kg')).toBe('+1.3 kg');
    expect(formatWeightDelta(-0.8, 'kg')).toBe('−0.8 kg');
    expect(formatWeightDelta(0, 'kg')).toBe('0.0 kg');
  });

  it('abbreviates large volumes', () => {
    expect(formatVolume(12_450, 'kg')).toBe('12.5k kg');
    expect(formatVolume(2_500_000, 'kg')).toBe('2.5M kg');
    expect(formatVolume(950, 'kg')).toBe('950 kg');
  });
});

describe('durations', () => {
  it('formats durations and clocks', () => {
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(42)).toBe('42s');
    expect(formatDuration(540)).toBe('9m');
    expect(formatDuration(3725)).toBe('1h 2m');
    expect(formatClock(90)).toBe('1:30');
    expect(formatClock(5)).toBe('0:05');
  });
});

describe('text helpers', () => {
  it('humanizes enums and builds initials', () => {
    expect(humanize('full_body')).toBe('Full Body');
    expect(humanize(null)).toBe('—');
    expect(initials('Jane Doe')).toBe('JD');
  });

  it('parses user-typed decimals', () => {
    expect(parseDecimal('72,5')).toBe(72.5);
    expect(parseDecimal(' 80 ')).toBe(80);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });

  it('converts height', () => {
    expect(cmToFeetInches(180)).toEqual({ ft: 5, inch: 11 });
  });

  it('describes recent days', () => {
    const now = new Date();
    expect(relativeDay(now)).toBe('Today');
    expect(relativeDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12))).toBe('Yesterday');
    expect(relativeDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3, 12))).toBe('3 days ago');
  });
});

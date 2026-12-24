import type { ExerciseCategory } from '../types/api';

export interface ColorPalette {
  background: string;
  surface: string;
  surfaceAlt: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  /** Streak / fire accent. */
  streak: string;
  purple: string;
  overlay: string;
  chartGrid: string;
  tabBar: string;
}

export const lightColors: ColorPalette = {
  background: '#F3F4F7',
  surface: '#FFFFFF',
  surfaceAlt: '#ECEEF3',
  surfaceElevated: '#FFFFFF',
  border: '#E2E5EB',
  text: '#0E1116',
  textSecondary: '#596170',
  textTertiary: '#969DAA',
  textInverse: '#FFFFFF',
  primary: '#FF5A1F',
  primarySoft: 'rgba(255, 90, 31, 0.12)',
  onPrimary: '#FFFFFF',
  accent: '#5B5BF6',
  accentSoft: 'rgba(91, 91, 246, 0.12)',
  success: '#12A150',
  successSoft: 'rgba(18, 161, 80, 0.12)',
  warning: '#E08A00',
  warningSoft: 'rgba(224, 138, 0, 0.14)',
  danger: '#E5383B',
  dangerSoft: 'rgba(229, 56, 59, 0.12)',
  info: '#2F80ED',
  infoSoft: 'rgba(47, 128, 237, 0.12)',
  streak: '#FF5A1F',
  purple: '#8B4FE0',
  overlay: 'rgba(8, 10, 14, 0.45)',
  chartGrid: '#E7E9EE',
  tabBar: 'rgba(255, 255, 255, 0.96)',
};

export const darkColors: ColorPalette = {
  background: '#0B0D12',
  surface: '#151821',
  surfaceAlt: '#1D212C',
  surfaceElevated: '#1F2330',
  border: '#272C38',
  text: '#F4F6FA',
  textSecondary: '#A2A9B7',
  textTertiary: '#6A7180',
  textInverse: '#0E1116',
  primary: '#FF6B35',
  primarySoft: 'rgba(255, 107, 53, 0.16)',
  onPrimary: '#FFFFFF',
  accent: '#7C7CFF',
  accentSoft: 'rgba(124, 124, 255, 0.16)',
  success: '#2BD576',
  successSoft: 'rgba(43, 213, 118, 0.14)',
  warning: '#FFB020',
  warningSoft: 'rgba(255, 176, 32, 0.14)',
  danger: '#FF5A5F',
  dangerSoft: 'rgba(255, 90, 95, 0.14)',
  info: '#4C9AFF',
  infoSoft: 'rgba(76, 154, 255, 0.14)',
  streak: '#FF7A45',
  purple: '#B48CFF',
  overlay: 'rgba(0, 0, 0, 0.6)',
  chartGrid: '#232836',
  tabBar: 'rgba(21, 24, 33, 0.96)',
};

/** Gradient pairs used for category illustrations & tiles (same in both modes). */
export const categoryGradients: Record<ExerciseCategory, [string, string]> = {
  chest: ['#FF7A45', '#FF3D54'],
  back: ['#4F7BFF', '#6A4CFF'],
  shoulders: ['#00B4D8', '#0077B6'],
  biceps: ['#FF9F1C', '#FF6B00'],
  triceps: ['#F15BB5', '#9B5DE5'],
  legs: ['#2EC4B6', '#118AB2'],
  abs: ['#FFC300', '#FF8C00'],
  cardio: ['#FF4D6D', '#C9184A'],
  full_body: ['#7C7CFF', '#3A0CA3'],
};

export const brandGradient: [string, string] = ['#FF7A3D', '#FF3D54'];

/** User-selectable accent colours (Profile → Units & Goals → Appearance). */
export const ACCENTS = {
  orange: { label: 'Ember', light: '#FF5A1F', dark: '#FF6B35', gradient: ['#FF7A3D', '#FF3D54'] },
  blue: { label: 'Ocean', light: '#2F6BFF', dark: '#4C84FF', gradient: ['#4C8DFF', '#3A4BFF'] },
  green: { label: 'Mint', light: '#0E9F6E', dark: '#2BD58A', gradient: ['#1FC88A', '#0E8F6E'] },
  purple: { label: 'Violet', light: '#7B4DFF', dark: '#9A7BFF', gradient: ['#9B6BFF', '#6A3DF0'] },
  pink: { label: 'Rose', light: '#E63E8C', dark: '#FF5FA2', gradient: ['#FF5FA2', '#D6336C'] },
  teal: { label: 'Lagoon', light: '#0A8F98', dark: '#22C3CC', gradient: ['#22C3CC', '#0A7F98'] },
} as const satisfies Record<string, { label: string; light: string; dark: string; gradient: readonly [string, string] }>;

export type AccentName = keyof typeof ACCENTS;
export const DEFAULT_ACCENT: AccentName = 'orange';
export const isAccentName = (v: unknown): v is AccentName => typeof v === 'string' && v in ACCENTS;

/** "#RRGGBB" → "rgba(r, g, b, a)" */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

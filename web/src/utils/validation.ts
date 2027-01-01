/** Client-side validation mirroring the backend rules, for instant feedback. */
export const validators = {
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : 'Enter a valid email address'),
  password: (v: string) => {
    if (v.length < 8) return 'At least 8 characters';
    if (!/[A-Za-z]/.test(v)) return 'Must contain a letter';
    if (!/[0-9]/.test(v)) return 'Must contain a number';
    return null;
  },
  required: (label: string) => (v: string) => (v.trim() ? null : `${label} is required`),
  range: (label: string, min: number, max: number) => (v: number | null) =>
    v == null ? null : v < min || v > max ? `${label} must be between ${min} and ${max}` : null,
};

/** Password strength 0-4 for the strength meter. */
export function passwordStrength(pw: string): number {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

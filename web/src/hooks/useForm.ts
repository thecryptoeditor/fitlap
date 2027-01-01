import { useCallback, useState } from 'react';

type Validators<T> = Partial<{ [K in keyof T]: (value: T[K], all: T) => string | null }>;

/** Minimal form state + validation helper used by auth and profile forms. */
export function useForm<T extends Record<string, unknown>>(initial: T, validators: Validators<T> = {}) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string | null>>>({});
  const [submitted, setSubmitted] = useState(false);

  const validateField = useCallback(
    (key: keyof T, all: T) => validators[key]?.(all[key], all) ?? null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const set = useCallback(
    <K extends keyof T>(key: K, value: T[K]) => {
      setValues((prev) => {
        const next = { ...prev, [key]: value };
        // After the first submit, re-validate as the user types.
        if (submitted) setErrors((e) => ({ ...e, [key]: validateField(key, next) }));
        return next;
      });
    },
    [submitted, validateField],
  );

  const validate = useCallback(() => {
    setSubmitted(true);
    const next: Partial<Record<keyof T, string | null>> = {};
    let ok = true;
    for (const key of Object.keys(validators) as (keyof T)[]) {
      const err = validateField(key, values);
      next[key] = err;
      if (err) ok = false;
    }
    setErrors(next);
    return ok;
  }, [validators, validateField, values]);

  /** Apply server-side validation errors (from ApiError.details) to fields. */
  const setServerErrors = useCallback((details?: { path?: string; message: string }[]) => {
    if (!details) return;
    setErrors((e) => {
      const next = { ...e };
      for (const d of details) if (d.path) next[d.path as keyof T] = d.message;
      return next;
    });
  }, []);

  return { values, errors, set, validate, setValues, setServerErrors };
}

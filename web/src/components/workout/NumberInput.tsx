import { useEffect, useState } from 'react';
import { parseDecimal } from '../../utils/format';

/**
 * Number cell for set tables. Keeps the raw text while typing (so "72." or "" work)
 * and reports a parsed number, or null when empty.
 */
export function NumberInput({ value, onChange, placeholder = '—', integer, max, label, done }: { value: number | null; onChange: (v: number | null) => void; placeholder?: string; integer?: boolean; max: number; label: string; done?: boolean }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(value == null ? '' : String(value));
  }, [value, focused]);

  return (
    <input
      className={`num-cell${done ? ' is-done' : ''}`}
      inputMode={integer ? 'numeric' : 'decimal'}
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => {
        setFocused(true);
        e.currentTarget.select();
      }}
      onBlur={() => setFocused(false)}
      onChange={(e) => {
        const raw = e.target.value.replace(integer ? /[^0-9]/g : /[^0-9.,]/g, '');
        setText(raw);
        const n = parseDecimal(raw);
        if (n == null) return onChange(null);
        if (n < 0 || n > max) return;
        onChange(integer ? Math.round(n) : n);
      }}
    />
  );
}

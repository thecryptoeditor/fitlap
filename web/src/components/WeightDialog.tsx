import { useState } from 'react';
import { errorMessage } from '../api/client';
import type { WeightRecord, WeightUnit } from '../api/types';
import { useDeleteWeight, useSaveWeight } from '../hooks/useWeights';
import { kgToUnit, parseDecimal, round, unitToKg } from '../utils/format';
import { useToast } from './Toast';
import { Button, Dialog, TextArea, TextField } from './ui';

const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** Add or edit a body weight entry. */
export function WeightDialog({ unit, record, onClose }: { unit: WeightUnit; record?: WeightRecord | null; onClose: () => void }) {
  const toast = useToast();
  const save = useSaveWeight();
  const remove = useDeleteWeight();
  const [value, setValue] = useState(record ? String(round(kgToUnit(record.weightKg, unit), 1)) : '');
  const [when, setWhen] = useState(localInput(record ? new Date(record.recordedAt) : new Date()));
  const [note, setNote] = useState(record?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const n = parseDecimal(value);
    const kg = n == null ? null : unitToKg(n, unit);
    if (kg == null || kg < 20 || kg > 500) return setError(`Enter a weight between ${round(kgToUnit(20, unit), 0)} and ${round(kgToUnit(500, unit), 0)} ${unit}`);
    const recordedAt = new Date(when);
    if (recordedAt.getTime() > Date.now() + 60_000) return setError("The date can't be in the future");
    save.mutate(
      { id: record?.id, body: { weightKg: round(kg, 2), unit, recordedAt: recordedAt.toISOString(), note: note.trim() } },
      {
        onSuccess: () => {
          toast(record ? 'Weight updated' : 'Weight logged');
          onClose();
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  return (
    <Dialog
      title={record ? 'Edit weight' : 'Log weight'}
      onClose={onClose}
      footer={
        <>
          {record && (
            <Button
              variant="ghost"
              size="md"
              className="c-danger sheet__left"
              loading={remove.isPending}
              onClick={() => remove.mutate(record.id, { onSuccess: () => (toast('Entry deleted', 'info'), onClose()), onError: (e) => setError(errorMessage(e)) })}
            >
              Delete
            </Button>
          )}
          <Button variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button size="md" loading={save.isPending} onClick={submit}>
            Save
          </Button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <TextField label="Weight" icon="scale" inputMode="decimal" suffix={unit} autoFocus value={value} onChange={(e) => (setValue(e.target.value), setError(null))} error={error} />
        <TextField label="When" type="datetime-local" value={when} max={localInput(new Date())} onChange={(e) => setWhen(e.target.value)} />
        <TextArea label="Note" value={note} maxLength={500} placeholder="Optional" onChange={(e) => setNote(e.target.value)} />
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

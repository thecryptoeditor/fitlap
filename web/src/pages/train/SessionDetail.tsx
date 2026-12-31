import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { ApiError, errorMessage } from '../../api/client';
import { CategoryCode } from '../../components/exercise';
import { useToast } from '../../components/Toast';
import { describeSet } from '../../components/workout/setFields';
import { Button, ButtonLink, Confirm, Dialog, ErrorState, Loading, PageHead, Stat, TextField } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useDeleteSession, useRepeatSession, useSaveSessionAsTemplate, useSession } from '../../hooks/useWorkouts';
import { formatDuration, formatVolume, label, longDate } from '../../utils/format';
import { RECORD_LABEL, recordValue } from '../../utils/records';

export function SessionDetail() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const justFinished = params.get('done') === '1';
  const navigate = useNavigate();
  const toast = useToast();
  const unit = useUnit();
  const q = useSession(id);
  const repeat = useRepeatSession();
  const template = useSaveSessionAsTemplate();
  const remove = useDeleteSession();
  const [deleting, setDeleting] = useState(false);
  const [naming, setNaming] = useState<string | null>(null);

  if (q.isLoading) return <Loading />;
  if (!q.data)
    return (
      <div className="page">
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      </div>
    );
  const s = q.data;
  if (s.status === 'in_progress') return <Navigate to={`/app/session/${s.id}`} replace />;

  const doRepeat = () =>
    repeat.mutate(s.id, {
      onSuccess: (n) => navigate(`/app/session/${n.id}`),
      onError: (e) => {
        const active = e instanceof ApiError && e.code === 'SESSION_IN_PROGRESS' ? (e.details as unknown as { sessionId?: string } | undefined)?.sessionId : undefined;
        if (active) {
          toast('Finish your current workout first. Taking you there.', 'info');
          navigate(`/app/session/${active}`);
        } else toast(errorMessage(e), 'error');
      },
    });

  return (
    <div className="page">
      <PageHead
        back={{ to: '/app/history', label: 'History' }}
        kicker={`${longDate(s.startedAt)} · ${new Date(s.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`}
        title={s.name}
        actions={
          <>
            <ButtonLink to={`/app/session/${s.id}`} icon="edit">
              Edit
            </ButtonLink>
            <Button icon="copy" onClick={() => setNaming(s.name)}>
              Save as plan
            </Button>
            <Button variant="primary" icon="repeat" loading={repeat.isPending} onClick={doRepeat}>
              Do it again
            </Button>
          </>
        }
      />

      {justFinished && (
        <section className="celebrate">
          <span className="label">Workout complete</span>
          <h2>{s.records.length ? `${s.records.length} new record${s.records.length === 1 ? '' : 's'}.` : 'Done. That counts.'}</h2>
          <p>
            {formatDuration(s.durationSeconds)} · {s.totalSets} sets · {formatVolume(s.totalVolumeKg, unit)} moved
          </p>
        </section>
      )}

      <section className="sheet cols-4">
        <div className="cell">
          <Stat label="Duration" value={formatDuration(s.durationSeconds)} />
        </div>
        <div className="cell">
          <Stat label="Sets" value={s.totalSets} />
        </div>
        <div className="cell">
          <Stat label="Reps" value={s.totalReps} />
        </div>
        <div className="cell">
          <Stat label="Volume" value={formatVolume(s.totalVolumeKg, unit)} />
        </div>
      </section>

      {s.records.length > 0 && (
        <section className="section">
          <h2 className="section__title">Records set</h2>
          <div className="sheet cols-3">
            {s.records.map((r) => (
              <div key={r.id} className="cell cell--tight">
                <span className="label signal">{RECORD_LABEL[r.type]}</span>
                <span style={{ fontWeight: 600, fontSize: 17 }}>{r.exerciseName}</span>
                <span className="num" style={{ fontSize: 26 }}>
                  {recordValue(r.type, r.value, unit)}
                </span>
                {r.previousValue != null && <span className="muted" style={{ fontSize: 13 }}>Was {recordValue(r.type, r.previousValue, unit)}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <h2 className="section__title">Exercises</h2>
        <div className="sheet cols-2">
          {s.exercises.map((e, i) => {
            const done = e.sets.filter((x) => x.completed);
            return (
              <div key={e.id} className="cell">
                <div className="cell__head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <CategoryCode category={e.category} size={38} />
                    <div style={{ minWidth: 0 }}>
                      <span className="label">
                        {String(i + 1).padStart(2, '0')} / {label(e.category)}
                      </span>
                      <Link to={`/app/progress/exercise/${e.exerciseId}`} className="sets-card__name">
                        {e.exerciseName}
                      </Link>
                    </div>
                  </div>
                  <span className="label">{done.length} sets</span>
                </div>
                <div className="rows">
                  {done.map((set, si) => (
                    <div key={si} className="row" style={{ gridTemplateColumns: '28px 1fr', padding: '9px 4px' }}>
                      <span className="row__idx">{si + 1}</span>
                      <span className="num">{describeSet(set, e.exerciseType, unit)}</span>
                    </div>
                  ))}
                </div>
                {e.notes && <p className="muted">{e.notes}</p>}
              </div>
            );
          })}
        </div>
        {s.notes && (
          <div className="state">
            <span className="label">Notes</span>
            <p style={{ color: 'var(--ink-2)' }}>{s.notes}</p>
          </div>
        )}
      </section>

      <div>
        <Button variant="danger" icon="trash" onClick={() => setDeleting(true)}>
          Delete workout
        </Button>
      </div>

      {deleting && (
        <Confirm
          title="Delete this workout?"
          message="It will be removed from your history, stats and records."
          confirmLabel="Delete"
          danger
          busy={remove.isPending}
          onClose={() => setDeleting(false)}
          onConfirm={() =>
            remove.mutate(s.id, {
              onSuccess: () => {
                toast('Workout deleted', 'info');
                navigate('/app/history', { replace: true });
              },
              onError: (e) => toast(errorMessage(e), 'error'),
            })
          }
        />
      )}
      {naming != null && (
        <Dialog
          title="Save as plan"
          onClose={() => setNaming(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setNaming(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                loading={template.isPending}
                onClick={() =>
                  template.mutate(
                    { id: s.id, name: naming.trim() || undefined },
                    { onSuccess: (w) => (toast(`Saved "${w.name}" to your plans`), setNaming(null)), onError: (e) => toast(errorMessage(e), 'error') },
                  )
                }
              >
                Save plan
              </Button>
            </>
          }
        >
          <TextField label="Plan name" value={naming} maxLength={100} onChange={(e) => setNaming(e.target.value)} />
        </Dialog>
      )}
    </div>
  );
}

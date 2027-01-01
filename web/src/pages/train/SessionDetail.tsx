import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { ApiError, errorMessage } from '../../api/client';
import { CelebrationCard } from '../../components/CelebrationCard';
import { categoryIcon } from '../../components/exercise';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { describeSet } from '../../components/workout/setFields';
import { Button, Card, Confirm, Dialog, ErrorState, IconLink, ListGroup, ListRow, LoadingState, Screen, SectionHeader, TextField } from '../../components/ui';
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

  if (q.isLoading) return <LoadingState />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  const s = q.data;
  if (s.status === 'in_progress') return <Navigate to={`/app/session/${s.id}`} replace />;

  const doRepeat = () =>
    repeat.mutate(s.id, {
      onSuccess: (n) => void navigate(`/app/session/${n.id}`),
      onError: (e) => {
        const active = e instanceof ApiError && e.code === 'SESSION_IN_PROGRESS' ? (e.details as unknown as { sessionId?: string } | undefined)?.sessionId : undefined;
        if (active) {
          toast('Finish your current workout first. Taking you there.', 'info');
          void navigate(`/app/session/${active}`);
        } else toast(errorMessage(e), 'error');
      },
    });

  const time = new Date(s.startedAt).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  const stats = [
    { label: 'Duration', value: formatDuration(s.durationSeconds) },
    { label: 'Sets', value: String(s.totalSets) },
    { label: 'Reps', value: String(s.totalReps) },
    { label: 'Volume', value: formatVolume(s.totalVolumeKg, unit) },
  ];

  return (
    <Screen
      back={{ to: '/app/history', label: 'History' }}
      title={s.name}
      subtitle={`${longDate(s.startedAt)} · ${time}`}
      right={<IconLink to={`/app/session/${s.id}`} icon="edit" label="Edit workout" tone="soft" size={40} />}
    >
      {justFinished && <CelebrationCard records={s.records.length} sets={s.totalSets} />}

      <div className="ws">
        <aside className="ws__side">
          <Card className="summary-card summary-card--grid">
            {stats.map((x) => (
              <div key={x.label}>
                <div className="t-title3 w8 clip">{x.value}</div>
                <div className="t-caption c3">{x.label}</div>
              </div>
            ))}
          </Card>
          {s.notes && (
            <Card className="stack ws-last" style={{ gap: 4 }}>
              <span className="t-overline">Notes</span>
              <p className="t-subhead">{s.notes}</p>
            </Card>
          )}
          <div className="stack ws-last" style={{ gap: 10 }}>
            <Button block icon="repeat" loading={repeat.isPending} onClick={doRepeat}>
              Do it again
            </Button>
            <Button variant="secondary" size="md" block icon="layers" onClick={() => setNaming(s.name)}>
              Save as template
            </Button>
            <Button variant="ghost" size="md" block className="c-danger" icon="trash" onClick={() => setDeleting(true)}>
              Delete workout
            </Button>
          </div>
        </aside>

        <div className="ws__main">
          {s.records.length > 0 && (
            <ListGroup title={`Personal records · ${s.records.length}`}>
              {s.records.map((r) => (
                <ListRow
                  key={r.id}
                  icon="trophy"
                  tint="warning"
                  title={r.exerciseName}
                  subtitle={`${RECORD_LABEL[r.type]}${r.previousValue != null ? ` · was ${recordValue(r.type, r.previousValue, unit)}` : ''}`}
                  right={<span className="t-subhead w7 c-primary">{recordValue(r.type, r.value, unit)}</span>}
                />
              ))}
            </ListGroup>
          )}

          <section className="stack">
            <SectionHeader title="Exercises" />
            <div className="cards-2">
              {s.exercises.map((e) => {
                const done = e.sets.filter((x) => x.completed);
                return (
                  <Card key={e.id} className="stack">
                    <Link to={`/app/progress/exercise/${e.exerciseId}`} className="row">
                      <span className="icon-chip icon-chip--primary" style={{ width: 36, height: 36, borderRadius: 11 }}>
                        <Icon name={categoryIcon(e.category)} size={18} strokeWidth={2} />
                      </span>
                      <span className="grow">
                        <span className="t-headline clip" style={{ display: 'block' }}>
                          {e.exerciseName}
                        </span>
                        <span className="t-caption c3">
                          {label(e.category)} · {done.length} sets
                        </span>
                      </span>
                      <Icon name="chevronRight" size={18} className="c3" />
                    </Link>
                    <div className="done-sets">
                      {done.map((set, si) => (
                        <div key={si} className="row" style={{ gap: 10 }}>
                          <span className="set-badge is-done">{si + 1}</span>
                          <span className="t-subhead tnum">{describeSet(set, e.exerciseType, unit)}</span>
                        </div>
                      ))}
                    </div>
                    {e.notes && <p className="t-footnote c2">{e.notes}</p>}
                  </Card>
                );
              })}
            </div>
          </section>
        </div>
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
                void navigate('/app/history', { replace: true });
              },
              onError: (e) => toast(errorMessage(e), 'error'),
            })
          }
        />
      )}
      {naming != null && (
        <Dialog
          title="Save as template"
          onClose={() => setNaming(null)}
          footer={
            <>
              <Button variant="secondary" size="md" onClick={() => setNaming(null)}>
                Cancel
              </Button>
              <Button
                size="md"
                loading={template.isPending}
                onClick={() =>
                  template.mutate(
                    { id: s.id, name: naming.trim() || undefined },
                    {
                      onSuccess: (w) => (toast(`Saved "${w.name}" as a template`), setNaming(null)),
                      onError: (e) => toast(errorMessage(e), 'error'),
                    },
                  )
                }
              >
                Save
              </Button>
            </>
          }
        >
          <TextField label="Template name" value={naming} maxLength={100} onChange={(e) => setNaming(e.target.value)} />
        </Dialog>
      )}
    </Screen>
  );
}

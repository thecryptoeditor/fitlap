import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { errorMessage } from '../../api/client';
import type { Workout } from '../../api/types';
import { SessionRow } from '../../components/SessionRow';
import { useToast } from '../../components/Toast';
import { Button, ButtonLink, Confirm, Empty, ErrorState, IconButton, Loading, PageHead } from '../../components/ui';
import { useNow } from '../../hooks/useNow';
import { useUnit } from '../../hooks/useProfile';
import { useStartWorkout } from '../../hooks/useStartWorkout';
import { useActiveSession, useDeleteWorkout, useDuplicateWorkout, useSessionHistory, useWorkouts } from '../../hooks/useWorkouts';
import { formatClock, label, relativeDay } from '../../utils/format';

function ActiveBanner() {
  const { data } = useActiveSession();
  const now = useNow(1000, !!data);
  if (!data) return null;
  const done = data.exercises.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
  return (
    <Link to={`/app/session/${data.id}`} className="live-banner">
      <span className="label">
        <span className="dot dot--live" style={{ display: 'inline-block', marginRight: 8, background: 'currentColor' }} />
        Workout in progress
      </span>
      <span className="live-banner__clock num">{formatClock(Math.max(0, Math.floor((now - new Date(data.startedAt).getTime()) / 1000)))}</span>
      <span className="live-banner__name">{data.name}</span>
      <span className="label">
        {data.exercises.length} exercises · {done} sets done · Resume →
      </span>
    </Link>
  );
}

function PlanCard({ w, onStart, onDelete }: { w: Workout; onStart: () => void; onDelete: () => void }) {
  const toast = useToast();
  const duplicate = useDuplicateWorkout();
  const navigate = useNavigate();
  return (
    <article className="cell plan-card">
      <div className="cell__head">
        <span className="label">{w.isTemplate ? 'Template' : 'Plan'}</span>
        <div style={{ display: 'flex' }}>
          <IconButton icon="edit" label={`Edit ${w.name}`} onClick={() => navigate(`/app/train/plans/${w.id}`)} />
          <IconButton icon="copy" label={`Duplicate ${w.name}`} onClick={() => duplicate.mutate(w.id, { onSuccess: () => toast('Plan duplicated'), onError: (e) => toast(errorMessage(e), 'error') })} />
          <IconButton icon="trash" label={`Delete ${w.name}`} onClick={onDelete} />
        </div>
      </div>
      <div style={{ display: 'grid', gap: 6 }}>
        <h3 className="plan-card__name">{w.name}</h3>
        <span className="muted" style={{ fontSize: 14 }}>
          {w.exerciseCount} exercises · {w.setCount} sets
        </span>
      </div>
      <div className="chips">
        {w.categories.slice(0, 4).map((c) => (
          <span key={c} className="tag">
            {label(c)}
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', gap: 8 }}>
        <span className="label">{w.lastPerformedAt ? `Last done ${relativeDay(w.lastPerformedAt)}` : 'Not done yet'}</span>
        <Button size="sm" variant="primary" icon="play" onClick={onStart} disabled={!w.exerciseCount}>
          Start
        </Button>
      </div>
    </article>
  );
}

export function Train() {
  const unit = useUnit();
  const toast = useToast();
  const start = useStartWorkout();
  const workouts = useWorkouts();
  const history = useSessionHistory(5);
  const remove = useDeleteWorkout();
  const [deleting, setDeleting] = useState<Workout | null>(null);
  const recent = history.data?.pages[0]?.items ?? [];

  return (
    <div className="page">
      <PageHead
        index="02"
        kicker="Train"
        title={<>Train<span className="signal">.</span></>}
        actions={
          <>
            <ButtonLink to="/app/session/log" icon="clock">
              Log past workout
            </ButtonLink>
            <ButtonLink to="/app/train/plans/new" icon="plus">
              New plan
            </ButtonLink>
            <Button variant="primary" icon="play" loading={start.isPending} onClick={() => start.start()}>
              Empty workout
            </Button>
          </>
        }
      />

      <ActiveBanner />

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Your plans</h2>
          <span className="label">{workouts.data?.length ?? 0} saved</span>
        </div>
        {workouts.isLoading ? (
          <Loading />
        ) : !workouts.data ? (
          <ErrorState error={workouts.error} onRetry={() => void workouts.refetch()} />
        ) : workouts.data.length === 0 ? (
          <Empty title="No plans yet" action={<ButtonLink to="/app/train/plans/new" variant="primary" icon="plus">Build a plan</ButtonLink>}>
            Save the workouts you do often, then start them in one click.
          </Empty>
        ) : (
          <div className="sheet cols-3">
            {workouts.data.map((w) => (
              <PlanCard key={w.id} w={w} onStart={() => start.start({ workoutId: w.id })} onDelete={() => setDeleting(w)} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Recently finished</h2>
          <Link to="/app/history" className="label link">
            Full history
          </Link>
        </div>
        {recent.length ? (
          <div className="rows">
            {recent.map((s, i) => (
              <SessionRow key={s.id} s={s} unit={unit} index={i} />
            ))}
          </div>
        ) : (
          <Empty title="Nothing finished yet">Finished workouts show up here.</Empty>
        )}
      </section>

      {deleting && (
        <Confirm
          title={`Delete "${deleting.name}"?`}
          message="Your workout history stays. Only this plan is removed."
          confirmLabel="Delete plan"
          danger
          busy={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => (toast('Plan deleted', 'info'), setDeleting(null)),
              onError: (e) => toast(errorMessage(e), 'error'),
            })
          }
        />
      )}
    </div>
  );
}

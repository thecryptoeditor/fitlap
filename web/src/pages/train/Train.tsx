import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { errorMessage } from '../../api/client';
import type { Workout, WorkoutSession } from '../../api/types';
import { categoryIcon } from '../../components/exercise';
import { Icon } from '../../components/Icon';
import { SessionCard } from '../../components/SessionCard';
import { useToast } from '../../components/Toast';
import { ActionSheet, Badge, Button, ButtonLink, CardButton, Card, Confirm, EmptyState, ErrorState, IconLink, Screen, SectionHeader, SegmentedControl, Skeleton } from '../../components/ui';
import { useNow } from '../../hooks/useNow';
import { useUnit } from '../../hooks/useProfile';
import { useStartWorkout } from '../../hooks/useStartWorkout';
import { useActiveSession, useDeleteWorkout, useDuplicateWorkout, useSessionHistory, useWorkouts } from '../../hooks/useWorkouts';
import { formatClock, relativeDay } from '../../utils/format';

type Filter = 'all' | 'workouts' | 'templates';

export function Train() {
  const unit = useUnit();
  const toast = useToast();
  const navigate = useNavigate();
  const start = useStartWorkout();
  const [filter, setFilter] = useState<Filter>('all');
  const active = useActiveSession();
  const workouts = useWorkouts(filter === 'all' ? undefined : filter === 'templates');
  const history = useSessionHistory(3);
  const duplicate = useDuplicateWorkout();
  const remove = useDeleteWorkout();
  const [menu, setMenu] = useState<Workout | null>(null);
  const [deleting, setDeleting] = useState<Workout | null>(null);
  const recent = history.data?.pages[0]?.items ?? [];

  return (
    <Screen
      title="Workout"
      subtitle="Plan, start and log your sessions"
      right={
        <>
          <IconLink to="/app/calendar" icon="calendar" label="Workout calendar" size={40} />
          <IconLink to="/app/train/plans/new" icon="addCircle" label="New workout plan" size={44} />
        </>
      }
    >
      <div className="train-actions">
        {active.data ? (
          <ActiveBanner session={active.data} />
        ) : (
          <Button block icon="playFill" loading={start.isPending} onClick={() => start.start({ name: 'Quick Workout' })}>
            Start empty workout
          </Button>
        )}
        <ButtonLink to="/app/session/log" variant="secondary" size="md" icon="edit" block>
          Log a past workout
        </ButtonLink>
      </div>

      <div className="split">
        <section className="stack">
          <SectionHeader title="My workouts" action="New" to="/app/train/plans/new" />
          <SegmentedControl
            label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'workouts', label: 'Workouts' },
              { value: 'templates', label: 'Templates' },
            ]}
          />
          {workouts.isLoading ? (
            <>
              <Skeleton height={96} radius={20} />
              <Skeleton height={96} radius={20} />
            </>
          ) : workouts.error ? (
            <Card>
              <ErrorState compact error={workouts.error} onRetry={() => void workouts.refetch()} />
            </Card>
          ) : !workouts.data?.length ? (
            <Card>
              <EmptyState
                compact
                icon="list"
                title={filter === 'templates' ? 'No templates yet' : 'No workouts yet'}
                message={filter === 'templates' ? 'Save a plan as a template, or save a finished workout as one from its detail page.' : 'Build a routine once, then start it with one tap.'}
                action={
                  <ButtonLink to="/app/train/plans/new" size="md">
                    Create workout
                  </ButtonLink>
                }
              />
            </Card>
          ) : (
            workouts.data.map((w) => <WorkoutCard key={w.id} workout={w} onOpen={() => setMenu(w)} onStart={() => start.start({ workoutId: w.id })} />)
          )}
        </section>

        <section className="stack">
          <SectionHeader title="History" action={recent.length ? 'See all' : undefined} to="/app/history" />
          {history.isLoading ? (
            <Skeleton height={120} radius={20} />
          ) : recent.length === 0 ? (
            <Card>
              <EmptyState compact icon="clock" title="No history yet" message="Finished workouts appear here with sets, reps and volume." />
            </Card>
          ) : (
            recent.map((s) => <SessionCard key={s.id} session={s} unit={unit} />)
          )}
        </section>
      </div>

      {menu && (
        <ActionSheet
          title={menu.name}
          onClose={() => setMenu(null)}
          actions={[
            { label: 'Start workout', icon: 'playFill', onSelect: () => start.start({ workoutId: menu.id }) },
            { label: 'Edit', icon: 'edit', onSelect: () => void navigate(`/app/train/plans/${menu.id}`) },
            { label: 'Duplicate', icon: 'copy', onSelect: () => duplicate.mutate(menu.id, { onSuccess: () => toast('Workout duplicated'), onError: (e) => toast(errorMessage(e), 'error') }) },
            { label: 'Delete', icon: 'trash', danger: true, onSelect: () => setDeleting(menu) },
          ]}
        />
      )}
      {deleting && (
        <Confirm
          title={`Delete "${deleting.name}"?`}
          message="Your workout history is kept; only this plan is removed."
          confirmLabel="Delete"
          danger
          busy={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => (toast('Workout deleted', 'info'), setDeleting(null)),
              onError: (e) => toast(errorMessage(e), 'error'),
            })
          }
        />
      )}
    </Screen>
  );
}

function ActiveBanner({ session }: { session: WorkoutSession }) {
  const now = useNow(1000);
  const elapsed = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000));
  const done = session.exercises.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
  return (
    <Link to={`/app/session/${session.id}`} className="active-banner" aria-label={`Resume ${session.name}`}>
      <div className="grow">
        <span className="t-overline active-banner__dim">Workout in progress</span>
        <div className="t-title3 w8 clip">{session.name}</div>
        <span className="t-footnote active-banner__dim">
          {formatClock(elapsed)} · {session.exercises.length} exercises · {done} sets done
        </span>
      </div>
      <span className="active-banner__play">
        <Icon name="playFill" size={22} />
      </span>
    </Link>
  );
}

function WorkoutCard({ workout: w, onOpen, onStart }: { workout: Workout; onOpen: () => void; onStart: () => void }) {
  return (
    <div className="workout-card">
      <CardButton onClick={onOpen} label={`${w.name} options`} className="workout-card__main">
        <span className="icon-chip icon-chip--lg icon-chip--primary">
          <Icon name={w.categories[0] ? categoryIcon(w.categories[0]) : 'list'} size={22} strokeWidth={1.9} />
        </span>
        <span className="grow stack" style={{ gap: 2 }}>
          <span className="row" style={{ gap: 8 }}>
            <span className="t-headline clip">{w.name}</span>
            {w.isTemplate && <Badge label="Template" tone="accent" />}
          </span>
          <span className="t-footnote c2 clip">{w.exercises.length ? w.exercises.map((e) => e.exercise.name).join(' · ') : 'No exercises yet'}</span>
          <span className="t-caption c3">
            {w.exerciseCount} exercises · {w.setCount} sets{w.lastPerformedAt ? ` · last ${relativeDay(w.lastPerformedAt).toLowerCase()}` : ''}
          </span>
        </span>
      </CardButton>
      <button type="button" className="workout-card__play" onClick={onStart} aria-label={`Start ${w.name}`} disabled={!w.exerciseCount}>
        <Icon name="playFill" size={16} />
      </button>
    </div>
  );
}

import { useState } from 'react';
import type { Goal, GoalType } from '../../api/types';
import { GoalDialog } from '../../components/GoalDialog';
import { Icon, type IconName } from '../../components/Icon';
import { Badge, Button, Card, CardButton, EmptyState, ErrorState, ProgressBar, SegmentedControl, Skeleton } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useGoals } from '../../hooks/useProgress';
import { deadlineText, GOAL_META, goalValue } from '../../utils/goals';

const GOAL_ICON: Record<GoalType, IconName> = { target_weight: 'scale', weekly_workouts: 'calendar', daily_activity: 'flame', exercise_strength: 'dumbbell', exercise_reps: 'repeat' };

function GoalCard({ g, onEdit }: { g: Goal; onEdit: () => void }) {
  const unit = useUnit();
  const due = deadlineText(g);
  return (
    <CardButton onClick={onEdit} className="stack goal-card" label={g.title}>
      <div className="row">
        <span className={`icon-chip icon-chip--lg icon-chip--${g.achieved ? 'success' : 'primary'}`}>
          <Icon name={GOAL_ICON[g.type]} size={22} strokeWidth={1.9} />
        </span>
        <div className="grow">
          <div className="t-headline clip">{g.title}</div>
          <div className="t-caption c3">{GOAL_META[g.type].label}</div>
        </div>
        {g.achieved ? <Badge label="Reached" tone="success" /> : g.status !== 'active' ? <Badge label={g.status === 'completed' ? 'Done' : 'Archived'} /> : due ? <Badge label={due} tone={due.includes('overdue') ? 'danger' : 'neutral'} /> : null}
      </div>
      <div className="row" style={{ alignItems: 'baseline', gap: 6 }}>
        <span className="t-title2">{goalValue(g.type, g.currentValue, unit, g.unit)}</span>
        <span className="t-subhead c2">of {goalValue(g.type, g.targetValue, unit, g.unit)}</span>
        <span className="grow" />
        <span className={`t-subhead w7 ${g.achieved ? 'c-success' : 'c-primary'}`}>{Math.round(g.progressPercent ?? 0)}%</span>
      </div>
      <ProgressBar progress={g.progressPercent ?? 0} tone={g.achieved ? 'success' : 'primary'} label={g.title} />
      {g.history && g.history.length > 0 && (
        <div className="goal-history" aria-label="Recent history">
          {g.history.map((h) => (
            <span key={h.start} title={`${h.label}: ${h.value}`} className={h.achieved ? 'is-on' : ''} />
          ))}
        </div>
      )}
    </CardButton>
  );
}

export function GoalsPanel() {
  const [status, setStatus] = useState<'active' | 'completed' | 'abandoned'>('active');
  const [editing, setEditing] = useState<Goal | null | 'new'>(null);
  const q = useGoals(status);

  return (
    <>
      <Button block icon="plus" onClick={() => setEditing('new')}>
        New goal
      </Button>
      <SegmentedControl
        label="Status"
        value={status}
        onChange={setStatus}
        options={[
          { value: 'active', label: 'Active' },
          { value: 'completed', label: 'Done' },
          { value: 'abandoned', label: 'Archived' },
        ]}
      />
      {q.isLoading ? (
        <Skeleton height={140} radius={20} />
      ) : !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <Card>
          <EmptyState compact icon="target" title={status === 'active' ? 'No active goals' : 'Nothing here'} message={status === 'active' ? 'Set a target weight, a weekly habit or a lift to chase.' : undefined} />
        </Card>
      ) : (
        <div className="card-grid">
          {q.data.map((g) => (
            <GoalCard key={g.id} g={g} onEdit={() => setEditing(g)} />
          ))}
        </div>
      )}
      {editing && <GoalDialog goal={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

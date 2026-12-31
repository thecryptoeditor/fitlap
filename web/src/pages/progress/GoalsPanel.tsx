import { useState } from 'react';
import type { Goal } from '../../api/types';
import { GoalDialog } from '../../components/GoalDialog';
import { Button, Empty, ErrorState, Loading, Meter, Segmented } from '../../components/ui';
import { useUnit } from '../../hooks/useProfile';
import { useGoals } from '../../hooks/useProgress';
import { deadlineText, GOAL_META, goalValue } from '../../utils/goals';

function GoalCard({ g, onEdit }: { g: Goal; onEdit: () => void }) {
  const unit = useUnit();
  const due = deadlineText(g);
  return (
    <button type="button" className="cell cell--link goal-card" onClick={onEdit}>
      <div className="cell__head">
        <span className="label">{GOAL_META[g.type].label}</span>
        {g.achieved ? <span className="tag tag--ok">Reached</span> : g.status !== 'active' ? <span className="tag">{g.status === 'completed' ? 'Done' : 'Archived'}</span> : due ? <span className={`tag${due.includes('overdue') ? ' tag--signal' : ''}`}>{due}</span> : null}
      </div>
      <h3 className="plan-card__name">{g.title}</h3>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span className="num" style={{ fontSize: 32, letterSpacing: '-0.05em' }}>
          {goalValue(g.type, g.currentValue, unit, g.unit)}
        </span>
        <span className="muted">of {goalValue(g.type, g.targetValue, unit, g.unit)}</span>
      </div>
      <Meter percent={g.progressPercent} ok={g.achieved} label={g.title} />
      {g.history && g.history.length > 0 && (
        <div className="goal-history" aria-label="Recent history">
          {g.history.map((h) => (
            <span key={h.start} title={`${h.label}: ${h.value}`} className={h.achieved ? 'is-on' : ''} />
          ))}
        </div>
      )}
    </button>
  );
}

export function GoalsPanel() {
  const [status, setStatus] = useState<'active' | 'completed' | 'abandoned'>('active');
  const [editing, setEditing] = useState<Goal | null | 'new'>(null);
  const q = useGoals(status);

  return (
    <div className="section" style={{ gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Segmented
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'completed', label: 'Done' },
            { value: 'abandoned', label: 'Archived' },
          ]}
        />
        <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
          New goal
        </Button>
      </div>
      {q.isLoading ? (
        <Loading />
      ) : !q.data ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : q.data.length === 0 ? (
        <Empty title={status === 'active' ? 'No active goals' : 'Nothing here'} action={status === 'active' ? <Button size="sm" icon="plus" onClick={() => setEditing('new')}>Set a goal</Button> : undefined}>
          {status === 'active' ? 'Set a target weight, a weekly habit or a lift to chase.' : undefined}
        </Empty>
      ) : (
        <div className="sheet cols-3">
          {q.data.map((g) => (
            <GoalCard key={g.id} g={g} onEdit={() => setEditing(g)} />
          ))}
        </div>
      )}
      {editing && <GoalDialog goal={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

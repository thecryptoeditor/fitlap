import { useSearchParams } from 'react-router';
import { ListGroup, ListRow, Screen, SegmentedControl } from '../../components/ui';
import { GoalsPanel } from './GoalsPanel';
import { OverviewPanel } from './OverviewPanel';
import { RecordsPanel } from './RecordsPanel';
import { WeightPanel } from './WeightPanel';

const PANELS = [
  { value: 'weight', label: 'Weight' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'records', label: 'Records' },
  { value: 'goals', label: 'Goals' },
] as const;
type Panel = (typeof PANELS)[number]['value'];

const SUBTITLE: Record<Panel, string> = {
  weight: 'Your weight over time',
  analytics: 'How your training is trending',
  records: 'Personal bests and streaks',
  goals: 'Targets you are working towards',
};

export function Progress() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') === 'overview' ? 'analytics' : params.get('tab');
  const panel = (PANELS.find((p) => p.value === raw)?.value ?? 'weight') as Panel;

  return (
    <Screen title="Progress" subtitle={SUBTITLE[panel]}>
      <div className="segmented-wrap">
        <SegmentedControl label="Progress section" options={[...PANELS]} value={panel} onChange={(v) => setParams(v === 'weight' ? {} : { tab: v }, { replace: true })} />
      </div>
      <div key={panel} className="stack stack--lg panel">
        {panel === 'weight' && <WeightPanel />}
        {panel === 'analytics' && <OverviewPanel />}
        {panel === 'records' && <RecordsPanel />}
        {panel === 'goals' && <GoalsPanel />}
      </div>
      <ListGroup title="History">
        <ListRow icon="calendar" title="Workout calendar" subtitle="Training and rest days by month" to="/app/calendar" />
        <ListRow icon="clock" title="Workout history" subtitle="Every completed and logged workout" to="/app/history" />
        <ListRow icon="scale" title="Weight history" subtitle="Edit or delete weigh-ins" to="/app/progress/weight" />
        <ListRow icon="trophy" title="Achievements" subtitle="Every personal record you've set" to="/app/progress/achievements" />
      </ListGroup>
    </Screen>
  );
}

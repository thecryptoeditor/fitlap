import { useSearchParams } from 'react-router';
import { PageHead } from '../../components/ui';
import { GoalsPanel } from './GoalsPanel';
import { OverviewPanel } from './OverviewPanel';
import { RecordsPanel } from './RecordsPanel';
import { WeightPanel } from './WeightPanel';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'weight', label: 'Weight' },
  { key: 'records', label: 'Records' },
  { key: 'goals', label: 'Goals' },
] as const;
type Tab = (typeof TABS)[number]['key'];

export function Progress() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.key === params.get('tab'))?.key ?? 'overview') as Tab;

  return (
    <div className="page">
      <PageHead index="04" kicker="Progress" title={<>Progress<span className="signal">.</span></>} />
      <div className="tabs" role="tablist">
        {TABS.map((t, i) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setParams(t.key === 'overview' ? {} : { tab: t.key }, { replace: true })}>
            <span className="signal">{String(i + 1).padStart(2, '0')}</span> {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" key={tab} className="tab-panel">
        {tab === 'overview' && <OverviewPanel />}
        {tab === 'weight' && <WeightPanel />}
        {tab === 'records' && <RecordsPanel />}
        {tab === 'goals' && <GoalsPanel />}
      </div>
    </div>
  );
}

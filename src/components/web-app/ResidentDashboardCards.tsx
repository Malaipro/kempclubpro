import { useAppApi } from '@/components/app-shared/apiAdapter';
import { Button } from '@/components/ui/button';
import type { GoalReward } from './residentGoal';
import { TRAINING_KINDS, TRAINING_LABELS, type TrainingKind } from './residentCheckins';
import { useResidentQuery } from './useResidentQuery';
import { ResidentRewardRulesDialog } from './ResidentRewardRulesDialog';

export type ResidentDashboard = {
  activity_start: string;
  points: number;
  balance: number;
  rank: number | null;
  totals: Record<TrainingKind | 'total', number>;
  streak: number;
  full_weeks: number;
  awards: {
    training_count: number;
    week_points: number;
    week_coins: number;
    event_count?: number;
    event_points?: number;
    event_coins?: number;
    crash_test_count?: number;
    crash_test_points?: number;
    crash_test_coins?: number;
  };
  catalog: GoalReward[];
  goal_id: string | null;
};

export function ResidentDashboardCards({ account, onNavigate }: {
  account: string;
  onNavigate: (section: 'activities') => void;
}) {
  const { callApi } = useAppApi();
  const dashboard = useResidentQuery<ResidentDashboard>(callApi, account, 'get_resident_dashboard');
  const data = dashboard.data;

  return <section className="photo-glass space-y-3 p-3" aria-label="Мой прогресс">
    <h2 className="text-sm font-bold">Мой прогресс</h2>
    {data ? <>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg border border-border p-3"><strong className="block text-2xl">{data.points}</strong>Баллы резидента</div>
        <div className="rounded-lg border border-border p-3"><strong className="block text-2xl">{data.balance}</strong>Баланс коинов</div>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div><dt className="text-muted-foreground">Подтверждённые тренировки</dt><dd>{data.totals.total}</dd></div>
        <div><dt className="text-muted-foreground">Полных недель подряд</dt><dd>{data.streak}</dd></div>
        <div><dt className="text-muted-foreground">Место в клубном рейтинге</dt><dd>{data.rank == null ? '—' : `#${data.rank}`}</dd></div>
        <div><dt className="text-muted-foreground">Краш-тесты</dt><dd>{data.awards.crash_test_count ?? '—'}</dd></div>
      </dl>
      <ul className="flex flex-wrap gap-3 border-t border-border pt-2 text-xs">
        {TRAINING_KINDS.map(kind => <li key={kind}>{TRAINING_LABELS[kind]} <strong>{data.totals[kind]}</strong></li>)}
      </ul>
      <Button size="sm" variant="link" className="h-7 px-0 text-foreground" onClick={() => onNavigate('activities')}>Посмотреть статистику</Button>
    </> : dashboard.error
      ? <p className="text-xs">Прогресс недоступен. <Button variant="link" onClick={() => void dashboard.refetch()}>Повторить</Button></p>
      : <p className="text-xs text-muted-foreground">Загружаем прогресс…</p>}
    <ResidentRewardRulesDialog />
  </section>;
}

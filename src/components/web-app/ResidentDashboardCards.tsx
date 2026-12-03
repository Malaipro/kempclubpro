import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAppApi } from '@/components/app-shared/apiAdapter';
import { Button } from '@/components/ui/button';
import { ResidentGoalCard } from './ResidentGoalCard';
import type { GoalReward } from './residentGoal';
import type { ResidentCheckinsPayload } from './WebResidentCheckinsView';
import { TRAINING_KINDS, TRAINING_LABELS, STATUS_LABELS, attendanceStatus, weekProgress, type TrainingKind } from './residentCheckins';
import { residentQueryKey, useResidentQuery } from './useResidentQuery';

type Dashboard = {
  points: number;
  intensive_points: number;
  balance: number;
  rank: number | null;
  totals: Record<TrainingKind | 'total', number>;
  streak: number;
  catalog: GoalReward[];
  goal_id: string | null;
};

export function ResidentDashboardCards({ account, onNavigate }: {
  account: string;
  onNavigate: (section: 'activities' | 'rating' | 'shop') => void;
}) {
  const { callApi } = useAppApi();
  const cache = useQueryClient();
  const dashboard = useResidentQuery<Dashboard>(callApi, account, 'get_resident_dashboard');
  const checkins = useResidentQuery<ResidentCheckinsPayload>(callApi, account, 'get_resident_checkins');
  const goal = useMutation({
    mutationFn: (id: string | null) => callApi('set_resident_goal', { reward_id: id, expected_account: account }),
    onSuccess: () => cache.invalidateQueries({ queryKey: residentQueryKey(account, 'get_resident_dashboard') }),
  });
  const data = dashboard.data;
  const checkinsData = checkins.data;
  const week = checkinsData ? weekProgress(checkinsData.events, checkinsData.current_week) : null;
  const selectedReward = data?.catalog.find(item => item.id === data.goal_id) ?? null;

  return <div className="space-y-3 [&_strong]:tabular-nums">
    <section className="photo-glass space-y-3 p-3" aria-label="Мой прогресс">
      <h2 className="text-sm font-bold">Мой прогресс</h2>
      {data ? <>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-border p-3"><strong className="block text-2xl">{data.points}</strong>Баллы резидента</div>
          <div className="rounded-lg border border-border p-3"><strong className="block text-2xl">{data.balance}</strong>Баланс коинов</div>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div><dt className="text-muted-foreground">Баллы интенсива</dt><dd>{data.intensive_points}</dd></div>
          <div><dt className="text-muted-foreground">Тренировок подтверждено за всё время</dt><dd>{data.totals.total}</dd></div>
          <div><dt className="text-muted-foreground">Полных недель подряд</dt><dd>{data.streak}</dd></div>
          <div><dt className="text-muted-foreground">Место в рейтинге</dt><dd>{data.rank == null ? '—' : `#${data.rank}`}</dd></div>
        </dl>
        <ul className="flex flex-wrap gap-3 border-t border-border pt-2 text-xs">
          {TRAINING_KINDS.map(kind => <li key={kind}>{TRAINING_LABELS[kind]} <strong>{data.totals[kind]}</strong></li>)}
        </ul>
        <Button size="sm" variant="link" className="h-7 px-0 text-foreground" onClick={() => onNavigate('rating')}>Открыть рейтинг</Button>
      </> : dashboard.error
        ? <p className="text-xs">Прогресс недоступен. <Button variant="link" onClick={() => void dashboard.refetch()}>Повторить</Button></p>
        : <p className="text-xs text-muted-foreground">Загружаем прогресс…</p>}
    </section>

    <section className="photo-glass space-y-2 p-3" aria-label="Моя неделя">
      <div className="flex items-center justify-between"><h2 className="text-sm font-bold">Моя неделя</h2>
        {week && <strong className="rounded-full bg-[#E60000] px-2 py-1 text-xs text-white">{week.done}/3</strong>}
      </div>
      {week ? <>
        <ul className="divide-y divide-border text-xs">{week.slots.map(({ kind, planned, confirmed }) => {
          const active = planned.filter(event => event.is_active !== false);
          const pending = active.some(event => attendanceStatus(event) === 'pending');
          const absent = active.some(event => attendanceStatus(event) === 'absent');
          const status = confirmed ? STATUS_LABELS.confirmed : pending ? STATUS_LABELS.pending : absent ? STATUS_LABELS.absent
            : active.length ? 'Пока не подтверждено' : planned.length ? 'Отменено' : 'Нет в календаре';
          return <li key={kind} className="flex justify-between gap-2 py-2"><span>{TRAINING_LABELS[kind]}</span><span className="text-right text-muted-foreground">{status}</span></li>;
        })}</ul>
        <p className="text-xs text-muted-foreground">Видов до полной недели: {3 - week.done}. Недельный бонус: 10 баллов и 70 коинов.</p>
      </> : <p className="text-xs text-muted-foreground">{checkins.error ? 'Данные недели недоступны' : 'Загружаем неделю…'}</p>}
      <Button size="sm" variant="link" className="h-7 px-0 text-foreground" onClick={() => onNavigate('activities')}>Перейти в «Отметки»</Button>
    </section>

    {data && <ResidentGoalCard balance={data.balance} catalog={data.catalog} reward={selectedReward}
      unavailable={!!data.goal_id && !selectedReward} busy={goal.isPending}
      onSelect={reward => goal.mutate(reward?.id ?? null)} onShop={() => onNavigate('shop')} />}
    {goal.isError && <p role="alert" className="text-xs">Не удалось сохранить цель. Проверьте доступность награды и повторите.</p>}
  </div>;
}

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAppApi } from '@/components/app-shared/apiAdapter';
import { Button } from '@/components/ui/button';
import { ResidentGoalCard } from './ResidentGoalCard';
import { ResidentInvitations, WalletBreakdown, type ResidentReferralSummary } from './ResidentReferralSummary';
import type { GoalReward } from './residentGoal';
import type { ResidentCheckinsPayload } from './WebResidentCheckinsView';
import { TRAINING_KINDS, TRAINING_LABELS, STATUS_LABELS, attendanceStatus, eventsInActivityPeriod, formatActivityStart, weekProgress, type TrainingKind } from './residentCheckins';
import { residentQueryKey, useResidentQuery } from './useResidentQuery';

export type ResidentDashboard = {
  activity_start: string;
  points: number;
  balance: number;
  rank: number | null;
  totals: Record<TrainingKind | 'total', number>;
  streak: number;
  full_weeks: number;
  awards: { training_count: number; week_points: number; week_coins: number };
  catalog: GoalReward[];
  goal_id: string | null;
};

export function ResidentDashboardCards({ account, onNavigate }: {
  account: string;
  onNavigate: (section: 'activities' | 'rating' | 'shop' | 'schedule') => void;
}) {
  const { callApi } = useAppApi();
  const cache = useQueryClient();
  const dashboard = useResidentQuery<ResidentDashboard>(callApi, account, 'get_resident_dashboard');
  const referrals = useResidentQuery<ResidentReferralSummary>(callApi, account, 'get_resident_referral_summary');
  const checkins = useResidentQuery<ResidentCheckinsPayload>(callApi, account, 'get_resident_checkins');
  const goal = useMutation({
    mutationFn: (id: string | null) => callApi('set_resident_goal', { reward_id: id, expected_account: account }),
    onSuccess: () => cache.invalidateQueries({ queryKey: residentQueryKey(account, 'get_resident_dashboard') }),
  });
  const data = dashboard.data;
  const checkinsData = checkins.data;
  const week = checkinsData && data
    ? weekProgress(eventsInActivityPeriod(checkinsData.events, data.activity_start), checkinsData.current_week)
    : null;
  const balance = referrals.data?.balance ?? data?.balance ?? 0;
  const selectedReward = data?.catalog.find(item => item.id === data.goal_id) ?? null;

  return <div className="space-y-3 [&_strong]:tabular-nums">
    <section className="photo-glass space-y-3 p-3" aria-label="Мой прогресс">
      <h2 className="text-sm font-bold">Мой прогресс</h2>
      {data ? <>
        <p className="text-xs text-muted-foreground">{formatActivityStart(data.activity_start)}</p>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-border p-3"><strong className="block text-2xl">{data.points}</strong>Баллы резидента</div>
          <div className="rounded-lg border border-border p-3"><strong className="block text-2xl">{balance}</strong>Баланс коинов</div>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div><dt className="text-muted-foreground">Подтверждённые тренировки</dt><dd>{data.totals.total}</dd></div>
          <div><dt className="text-muted-foreground">Полных недель подряд</dt><dd>{data.streak}</dd></div>
          <div><dt className="text-muted-foreground">Место в клубном рейтинге</dt><dd>{data.rank == null ? '—' : `#${data.rank}`}</dd></div>
        </dl>
        <ul className="flex flex-wrap gap-3 border-t border-border pt-2 text-xs">
          {TRAINING_KINDS.map(kind => <li key={kind}>{TRAINING_LABELS[kind]} <strong>{data.totals[kind]}</strong></li>)}
        </ul>
        {referrals.data && <WalletBreakdown wallet={referrals.data} />}
        <Button size="sm" variant="link" className="h-7 px-0 text-foreground" onClick={() => onNavigate('activities')}>Моя статистика</Button>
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
        <p className="text-xs text-muted-foreground">
          {week.full ? 'Полная неделя завершена. ' : week.missing.length
            ? `Полная неделя пока недоступна: в календаре нет ${week.missing.map(kind => TRAINING_LABELS[kind]).join(', ')}. `
            : `Видов до полной недели: ${3 - week.done}. `}
          Недельный бонус: 10 баллов и 70 коинов.
        </p>
      </> : <p className="text-xs text-muted-foreground">{checkins.error ? 'Данные недели недоступны' : 'Загружаем неделю…'}</p>}
      <Button size="sm" variant="link" className="h-7 px-0 text-foreground" onClick={() => onNavigate('schedule')}>Перейти к расписанию</Button>
    </section>

    {referrals.data ? <ResidentInvitations wallet={referrals.data} /> : referrals.error &&
      <p className="text-xs text-muted-foreground">Данные приглашений недоступны.</p>}
    {data && <ResidentGoalCard balance={balance} catalog={data.catalog} reward={selectedReward}
      unavailable={!!data.goal_id && !selectedReward} busy={goal.isPending}
      onSelect={reward => goal.mutate(reward?.id ?? null)} onShop={() => onNavigate('shop')} />}
    {goal.isError && <p role="alert" className="text-xs">Не удалось сохранить цель. Проверьте доступность награды и повторите.</p>}
  </div>;
}

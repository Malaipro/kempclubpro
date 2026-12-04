import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Activity } from 'lucide-react';
import { useAppApi } from '@/components/app-shared/apiAdapter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ResidentGoalCard } from './ResidentGoalCard';
import type { ResidentDashboard } from './ResidentDashboardCards';
import type { ResidentCheckinsPayload } from './WebResidentCheckinsView';
import {
  TRAINING_KINDS, TRAINING_LABELS, attendanceLabel, eventsInActivityPeriod, formatActivityStart,
  STATUS_LABELS, attendanceStatus, isTraining, weekProgress,
} from './residentCheckins';
import { residentQueryKey, residentRefreshOptions, useResidentQuery } from './useResidentQuery';
import { ResidentInvitations, WalletBreakdown, type ResidentReferralSummary } from './ResidentReferralSummary';

type AwardHistory = {
  awards: {
    id: string;
    title: string | null;
    week_start: string | null;
    award_kind: 'training' | 'week_full' | 'club_event';
    history: { at: string; points: number | null; coins: number | null }[];
  }[];
};

const fmt = (iso: string) => new Date(iso).toLocaleString('ru-RU', {
  timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const weekDate = (iso: string) => new Date(iso + 'T00:00:00+03:00').toLocaleDateString('ru-RU', { timeZone: 'Europe/Moscow' });
const signed = (value: number) => value > 0 ? `+${value}` : value;

export function WebResidentStatisticsView({ account, onNavigate }: {
  account: string;
  onNavigate: (section: 'schedule' | 'shop') => void;
}) {
  const { callApi } = useAppApi();
  const dashboard = useResidentQuery<ResidentDashboard>(callApi, account, 'get_resident_dashboard');
  const checkins = useResidentQuery<ResidentCheckinsPayload>(callApi, account, 'get_resident_checkins');
  const awards = useResidentQuery<AwardHistory>(callApi, account, 'get_resident_rewards');
  const referrals = useResidentQuery<ResidentReferralSummary>(callApi, account, 'get_resident_referral_summary');
  const cache = useQueryClient();
  const goal = useMutation({
    mutationFn: (id: string | null) => callApi('set_resident_goal', { reward_id: id, expected_account: account }),
    onSuccess: () => cache.invalidateQueries({ queryKey: residentQueryKey(account, 'get_resident_dashboard') }),
  });
  const data = dashboard.data;
  const balance = referrals.data?.balance ?? data?.balance ?? 0;
  const selectedReward = data?.catalog.find(item => item.id === data.goal_id) ?? null;
  const week = data && checkins.data
    ? weekProgress(eventsInActivityPeriod(checkins.data.events, data.activity_start), checkins.data.current_week)
    : null;
  const now = new Date(checkins.data?.now ?? Date.now());
  const history = (checkins.data?.events ?? []).filter(event => isTraining(event.club_kind)
    && Date.parse(event.start_time) <= now.getTime());
  const events = data ? eventsInActivityPeriod(history, data.activity_start) : [];
  const weeks = [...new Set(events.map(event => event.week_start))].sort().reverse();

  return <div className="min-h-screen pb-24">
    <header className="app-section-header px-4 pb-6 pt-8 text-center text-primary-foreground">
      <Activity className="mx-auto mb-2 h-6 w-6" />
      <h1 className="text-xl font-bold">Моя статистика</h1>
      {data && <p className="text-sm text-primary-foreground/75">{formatActivityStart(data.activity_start)}</p>}
    </header>
    <div className="space-y-3 p-4">
      {(dashboard.error || checkins.error || awards.error || referrals.error) && <p role="alert" className="text-sm text-destructive">
        Часть статистики недоступна.
        <Button variant="link" onClick={() => void Promise.all([dashboard.refetch(), checkins.refetch(), awards.refetch(), referrals.refetch()])}>Повторить</Button>
      </p>}
      {data ? <Card><CardContent className="space-y-3 p-4">
        <h2 className="text-sm font-semibold">Тренировки и прогресс</h2>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt>Баллы резидента</dt><dd className="font-bold">{data.points}</dd></div>
          <div><dt>Баланс коинов</dt><dd className="font-bold">{balance}</dd></div>
          <div><dt>Подтверждённые тренировки</dt><dd className="font-bold">{data.totals.total}</dd></div>
          <div><dt>Тренировок с начислением</dt><dd className="font-bold">{data.awards.training_count}</dd></div>
          <div><dt>Полных недель</dt><dd className="font-bold">{data.full_weeks}</dd></div>
          <div><dt>Полных недель подряд</dt><dd className="font-bold">{data.streak}</dd></div>
          <div><dt>Баллы недельных бонусов</dt><dd className="font-bold">{data.awards.week_points}</dd></div>
          <div><dt>Коины недельных бонусов</dt><dd className="font-bold">{data.awards.week_coins}</dd></div>
        </dl>
        <ul className="flex flex-wrap gap-3 border-t border-border pt-3 text-sm">
          {TRAINING_KINDS.map(kind => <li key={kind}>{TRAINING_LABELS[kind]} <strong>{data.totals[kind]}</strong></li>)}
        </ul>
      </CardContent></Card> : dashboard.isPending && <p className="text-sm text-muted-foreground">Загружаем статистику…</p>}

      <Card><CardContent className="space-y-2 p-4">
        <section aria-label="Текущая неделя">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Текущая неделя</h2>
            {week && <strong className="rounded-full bg-primary px-2 py-1 text-xs text-primary-foreground">{week.done}/3</strong>}
          </div>
          {week ? <>
            <ul className="mt-1 divide-y divide-border text-xs">
              {week.slots.map(({ kind, planned, confirmed }) => {
                const active = planned.filter(event => event.is_active !== false);
                const pending = active.some(event => attendanceStatus(event) === 'pending');
                const absent = active.some(event => attendanceStatus(event) === 'absent');
                const status = confirmed ? STATUS_LABELS.confirmed : pending ? STATUS_LABELS.pending : absent ? STATUS_LABELS.absent
                  : active.length ? 'Пока не подтверждено' : planned.length ? 'Отменено' : 'Нет в календаре';
                return <li key={kind} className="flex justify-between gap-2 py-2"><span>{TRAINING_LABELS[kind]}</span><span className="text-right text-muted-foreground">{status}</span></li>;
              })}
            </ul>
            <p className="text-xs text-muted-foreground">
              {week.full ? 'Полная неделя завершена. ' : week.missing.length
                ? `В календаре нет: ${week.missing.map(kind => TRAINING_LABELS[kind]).join(', ')}. `
                : `Видов до полной недели: ${3 - week.done}. `}
              Недельный бонус: 10 баллов и 70 коинов.
            </p>
          </> : <p className="text-xs text-muted-foreground">{checkins.error ? 'Данные недели недоступны' : 'Загружаем неделю…'}</p>}
          <Button size="sm" variant="link" className="mt-1 h-7 px-0 text-foreground" onClick={() => onNavigate('schedule')}>Перейти к расписанию</Button>
        </section>
      </CardContent></Card>

      {data?.awards.event_count !== undefined && <Card><CardContent className="space-y-2 p-4">
        <h2 className="text-sm font-semibold">Клубные мероприятия</h2>
        <dl className="grid grid-cols-3 gap-2 text-xs">
          <div><dt>Посещено</dt><dd className="font-bold">{data.awards.event_count}</dd></div>
          <div><dt>Баллы</dt><dd className="font-bold">{data.awards.event_points}</dd></div>
          <div><dt>Коины</dt><dd className="font-bold">{data.awards.event_coins}</dd></div>
        </dl>
      </CardContent></Card>}

      {data?.awards.crash_test_count !== undefined && <Card><CardContent className="space-y-2 p-4">
        <h2 className="text-sm font-semibold">Краш-тесты</h2>
        <dl className="grid grid-cols-3 gap-2 text-xs">
          <div><dt>Пройдено</dt><dd className="font-bold">{data.awards.crash_test_count}</dd></div>
          <div><dt>Получено баллов</dt><dd className="font-bold">{data.awards.crash_test_points}</dd></div>
          <div><dt>Получено коинов</dt><dd className="font-bold">{data.awards.crash_test_coins}</dd></div>
        </dl>
      </CardContent></Card>}

      {referrals.data && <Card><CardContent className="p-4"><WalletBreakdown wallet={referrals.data} /></CardContent></Card>}
      {referrals.data && <ResidentInvitations wallet={referrals.data} />}
      {data && <ResidentGoalCard balance={balance} catalog={data.catalog} reward={selectedReward}
        unavailable={!!data.goal_id && !selectedReward} busy={goal.isPending}
        onSelect={reward => goal.mutate(reward?.id ?? null)} onShop={() => onNavigate('shop')} />}
      {goal.isError && <p role="alert" className="text-xs">Не удалось сохранить цель. Проверьте доступность награды и повторите.</p>}

      <ResidentCoinHistory account={account} />

      <details className="space-y-2 rounded-lg border bg-card p-3">
        <summary className="cursor-pointer text-sm font-semibold">История недель</summary>
        <p className="text-xs text-muted-foreground">Тренировки из последних 12 недель сгруппированы по неделе зачёта.</p>
        {!!checkins.data && !weeks.length && <p className="text-sm text-muted-foreground">В новом периоде пока нет прошедших тренировок.</p>}
        {weeks.map(week => <Card key={week}><CardContent className="space-y-2 p-3">
          <h3 className="flex justify-between gap-2 text-sm font-semibold">
            <span>Неделя с {weekDate(week)}</span><span>{weekProgress(events, week).done}/3</span>
          </h3>
          <ul className="divide-y divide-border text-xs">
            {events.filter(event => event.week_start === week).map(event => <li key={event.schedule_id}
              className="flex justify-between gap-2 py-2">
              <span>{event.theme || event.title}<span className="block text-muted-foreground">{fmt(event.start_time)} МСК</span></span>
              <span className="text-right">{attendanceLabel(event, now)}</span>
            </li>)}
          </ul>
        </CardContent></Card>)}
      </details>

      <details className="space-y-2 rounded-lg border bg-card p-3">
        <summary className="cursor-pointer text-sm font-semibold">История наград за посещения</summary>
        <p className="text-xs text-muted-foreground">Последние 50 наград за тренировки и мероприятия, включая исправления и недельные бонусы.</p>
        {!!awards.data && !awards.data.awards.length && <p className="text-sm text-muted-foreground">Начислений пока нет.</p>}
        {awards.data?.awards.map(award => <Card key={award.id}><CardContent className="space-y-2 p-3">
          <h3 className="text-sm font-semibold">{award.award_kind === 'week_full'
            ? `Недельный бонус${award.week_start ? ' с ' + weekDate(award.week_start) : ''}`
            : award.title || (award.award_kind === 'club_event' ? 'Клубное мероприятие' : 'Тренировка')}</h3>
          <ul className="space-y-1 text-xs">
            {award.history.map((entry, index) => <li key={index} className="flex justify-between gap-2">
              <span className="text-muted-foreground">{fmt(entry.at)} МСК</span>
              <span>{[entry.points && `${signed(entry.points)} баллов`,
                entry.coins && `${signed(entry.coins)} коинов`].filter(Boolean).join(' · ')}</span>
            </li>)}
          </ul>
        </CardContent></Card>)}
      </details>
    </div>
  </div>;
}


function ResidentCoinHistory({ account }: { account: string }) {
  const [limit, setLimit] = useState(10);
  const transactions = useQuery({
    ...residentRefreshOptions,
    queryKey: residentQueryKey(account, `coin_transactions:${limit}`),
    queryFn: async () => {
      const { data, error } = await supabase.from('coin_transactions')
        .select('id,amount,reason,created_at')
        .eq('user_id', account)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit + 1);
      if (error) throw error;
      return data;
    },
    placeholderData: previous => previous,
  });

  return <details className="space-y-2 rounded-lg border bg-card p-3">
    <summary className="cursor-pointer text-sm font-semibold">История начислений и списаний</summary>
    {transactions.isPending && <p className="text-xs text-muted-foreground">Загружаем операции…</p>}
    {transactions.error && <p className="text-xs text-muted-foreground">Операции недоступны.
      <Button size="sm" variant="link" onClick={() => void transactions.refetch()}>Повторить</Button>
    </p>}
    {!transactions.error && transactions.data?.length === 0 && <p className="text-xs text-muted-foreground">Операций пока нет.</p>}
    {!!transactions.data?.length && <ul className="divide-y divide-border text-xs">
      {transactions.data.slice(0, limit).map(tx => <li key={tx.id} className="flex items-start justify-between gap-3 py-2">
        <div className="min-w-0 break-words">
          <p>{tx.reason || 'Операция с коинами'}</p>
          <time dateTime={tx.created_at} className="text-muted-foreground">{fmt(tx.created_at)} МСК</time>
        </div>
        <strong className="shrink-0 tabular-nums">{signed(tx.amount)}</strong>
      </li>)}
    </ul>}
    {(transactions.data?.length ?? 0) > limit && <Button size="sm" variant="outline"
      disabled={transactions.isFetching} onClick={() => setLimit(current => current + 10)}>Показать ещё</Button>}
  </details>;
}

import { Activity } from 'lucide-react';
import { useAppApi } from '@/components/app-shared/apiAdapter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { ResidentDashboard } from './ResidentDashboardCards';
import type { ResidentCheckinsPayload } from './WebResidentCheckinsView';
import {
  TRAINING_KINDS, TRAINING_LABELS, attendanceLabel, eventsInActivityPeriod, formatActivityStart,
  isTraining, weekProgress,
} from './residentCheckins';
import { useResidentQuery } from './useResidentQuery';
import { ResidentInvitations, WalletBreakdown, type ResidentReferralSummary } from './ResidentReferralSummary';

type AwardHistory = {
  awards: {
    id: string;
    title: string | null;
    week_start: string | null;
    award_kind: 'training' | 'week_full';
    history: { at: string; points: number | null; coins: number | null }[];
  }[];
};

const fmt = (iso: string) => new Date(iso).toLocaleString('ru-RU', {
  timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const weekDate = (iso: string) => new Date(iso + 'T00:00:00+03:00').toLocaleDateString('ru-RU', { timeZone: 'Europe/Moscow' });
const signed = (value: number) => value > 0 ? `+${value}` : value;

export function WebResidentStatisticsView({ account }: { account: string }) {
  const { callApi } = useAppApi();
  const dashboard = useResidentQuery<ResidentDashboard>(callApi, account, 'get_resident_dashboard');
  const checkins = useResidentQuery<ResidentCheckinsPayload>(callApi, account, 'get_resident_checkins');
  const awards = useResidentQuery<AwardHistory>(callApi, account, 'get_resident_rewards');
  const referrals = useResidentQuery<ResidentReferralSummary>(callApi, account, 'get_resident_referral_summary');
  const data = dashboard.data;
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
    <div className="space-y-5 p-4">
      {(dashboard.error || checkins.error || awards.error || referrals.error) && <p role="alert" className="text-sm text-destructive">
        Часть статистики недоступна.
        <Button variant="link" onClick={() => void Promise.all([dashboard.refetch(), checkins.refetch(), awards.refetch(), referrals.refetch()])}>Повторить</Button>
      </p>}
      {data ? <Card><CardContent className="space-y-3 p-4">
        <h2 className="font-semibold">Мой прогресс</h2>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt>Баллы резидента</dt><dd className="font-bold">{data.points}</dd></div>
          <div><dt>Баланс коинов</dt><dd className="font-bold">{referrals.data?.balance ?? data.balance}</dd></div>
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
        {referrals.data && <WalletBreakdown wallet={referrals.data} />}
      </CardContent></Card> : dashboard.isPending && <p className="text-sm text-muted-foreground">Загружаем статистику…</p>}

      {referrals.data && <ResidentInvitations wallet={referrals.data} />}

      <section className="space-y-2">
        <h2 className="font-semibold">История недель</h2>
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
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">История начислений</h2>
        <p className="text-xs text-muted-foreground">Последние 50 наград, включая исправления и недельные бонусы.</p>
        {!!awards.data && !awards.data.awards.length && <p className="text-sm text-muted-foreground">Начислений пока нет.</p>}
        {awards.data?.awards.map(award => <Card key={award.id}><CardContent className="space-y-2 p-3">
          <h3 className="text-sm font-semibold">{award.award_kind === 'week_full'
            ? `Недельный бонус${award.week_start ? ' с ' + weekDate(award.week_start) : ''}`
            : award.title || 'Тренировка'}</h3>
          <ul className="space-y-1 text-xs">
            {award.history.map((entry, index) => <li key={index} className="flex justify-between gap-2">
              <span className="text-muted-foreground">{fmt(entry.at)} МСК</span>
              <span>{[entry.points && `${signed(entry.points)} баллов`,
                entry.coins && `${signed(entry.coins)} коинов`].filter(Boolean).join(' · ')}</span>
            </li>)}
          </ul>
        </CardContent></Card>)}
      </section>
    </div>
  </div>;
}

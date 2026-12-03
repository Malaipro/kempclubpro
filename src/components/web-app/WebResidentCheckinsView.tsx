import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Activity, Loader2 } from 'lucide-react';
import { useAppApi } from '@/components/app-shared/apiAdapter';
import type { CallApi } from '@/components/app-shared/apiAdapter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  STATUS_LABELS, TRAINING_KINDS, TRAINING_LABELS, attendanceStatus, canSelfMark,
  fullWeekStreak, trainingTotals, weekProgress, ownClubEvents, clubEventStatus, type ResidentEvent,
} from './residentCheckins';
import type { ResidentRewardsPayload } from './residentRewards';
import { useResidentQuery, residentQueryKey } from './useResidentQuery';

export type ResidentCheckinsPayload = { error?: string; ok: boolean; now: string; current_week: string; events: ResidentEvent[] };

const ERRORS: Record<string, string> = {
  not_resident: 'Резидентские отметки доступны только подтверждённым резидентам клуба.',
  not_registered: 'Сначала запишитесь на это мероприятие.',
  event_not_started: 'Отметиться можно после начала мероприятия.',
  mark_window_closed: 'Срок отметки (7 дней) истёк.',
  already_reviewed: 'Основатель уже принял решение по этой отметке.',
  event_started: 'Запись закрыта: мероприятие уже началось.',
  not_authenticated: 'Войдите в приложение заново.',
  not_club_event: 'Это не мероприятие клуба.',
};
const explain = (m: string) => /Could not find the function|schema cache/i.test(m)
  ? 'Резидентские отметки подготовлены, но ещё не включены на сервере.'
  : ERRORS[m] ?? m;

const fmt = (iso: string) => new Date(iso).toLocaleString('ru-RU', {
  timeZone: 'Europe/Moscow', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});
const statusVariant = (s: string) => (s === 'confirmed' ? 'default' : s === 'pending' ? 'secondary' : 'outline');

export const WebResidentCheckinsView: React.FC<{ account: string | null }> = ({ account }) => {
  const { callApi } = useAppApi();
  return <CheckinsContent callApi={callApi} account={account} live />;
};

// Dev fixtures can render the same screen without sharing the application cache.
export const ResidentCheckinsContent: React.FC<{ callApi: CallApi }> = ({ callApi }) => {
  const [client] = useState(() => new QueryClient());
  return <QueryClientProvider client={client}><CheckinsContent callApi={callApi} account="preview" /></QueryClientProvider>;
};

const CheckinsContent: React.FC<{ callApi: CallApi; account: string | null; live?: boolean }> = ({ callApi, account, live }) => {
  const cache = useQueryClient();
  const checkins = useResidentQuery<ResidentCheckinsPayload>(callApi, account, 'get_resident_checkins');
  const rewardsQuery = useResidentQuery<ResidentRewardsPayload>(callApi, account, 'get_resident_rewards');
  const data = checkins.data?.ok ? checkins.data : null;
  const rewards = rewardsQuery.data?.ok ? rewardsQuery.data : null;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    if (!live || !data) return;
    // Server timestamps avoid granting eligibility from the device's wall clock.
    // Redraw at the next start or expiry, rather than updating every second.
    const now = Date.parse(data.now) + Math.max(0, Date.now() - checkins.dataUpdatedAt);
    const next = Math.min(...data.events.flatMap(event => {
      if (event.is_active === false || attendanceStatus(event) !== 'none') return [];
      const start = Date.parse(event.start_time);
      return [start, start + 7 * 86400000 + 1].filter(t => t > now);
    }));
    if (!Number.isFinite(next)) return;
    const timer = window.setTimeout(() => setClock(Date.now()), next - now + 5);
    return () => window.clearTimeout(timer);
  }, [checkins.dataUpdatedAt, clock, data, live]);

  const mark = async (id: string) => {
    if (busy) return;
    setError(null);
    setBusy(id);
    try {
      const res = await callApi<{ ok: boolean; error?: string; status?: string }>('request_attendance', {
        schedule_id: id, expected_account: live ? account : undefined,
      });
      if (!res?.ok) throw new Error(res?.error ?? 'Операция не выполнена');
      await cache.invalidateQueries({ queryKey: ['resident-web', account] });
    }
    catch (e) { setError(explain((e as Error).message)); }
    finally { setBusy(null); }
  };

  const events = data?.events ?? [];
  const week = data ? weekProgress(events, data.current_week) : null;
  const totals = trainingTotals(events);
  const streak = data ? fullWeekStreak(events, data.current_week) : 0;
  const now = data ? new Date(Date.parse(data.now) + (live ? Math.max(0, clock - checkins.dataUpdatedAt) : 0)) : new Date();
  const own = ownClubEvents(events);
  const weeks = [...new Set(events.map(e => e.week_start))].filter(w => w <= (data?.current_week ?? '')).sort().reverse();
  const recentOutsideWeek = events.filter(e => {
    const elapsed = now.getTime() - Date.parse(e.start_time);
    return e.week_start !== data?.current_week && elapsed >= 0 && elapsed <= 7 * 86400000
      && (canSelfMark(e, now) || attendanceStatus(e) !== 'none');
  });
  const loadError = checkins.error?.message ?? (checkins.data && !checkins.data.ok ? checkins.data.error ?? 'Не удалось загрузить отметки' : null);
  const renderEvent = (e: ResidentEvent) => {
    const status = attendanceStatus(e);
    return <div key={e.schedule_id} className="flex items-center justify-between gap-2 border-b border-border py-2 text-sm">
      <div>{e.theme || e.title}<span className="block text-xs text-muted-foreground">{fmt(e.start_time)} МСК</span></div>
      {canSelfMark(e, now) ? <Button size="sm" disabled={busy !== null} onClick={() => void mark(e.schedule_id)}>{busy === e.schedule_id ? '…' : 'Я был'}</Button>
        : e.is_active === false ? <Badge variant={statusVariant(status)}>{status === 'none' ? 'Отменено' : `Отменено · ${STATUS_LABELS[status]}`}</Badge>
        : status !== 'none' || Date.parse(e.start_time) <= now.getTime() ? <Badge variant={statusVariant(status)}>{STATUS_LABELS[status]}</Badge> : null}
    </div>;
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="app-section-header px-4 pb-6 pt-8 text-center text-primary-foreground">
        <Activity className="mx-auto mb-2 h-6 w-6" />
        <h1 className="text-xl font-bold text-primary-foreground">Отметки</h1>
        <p className="text-sm text-primary-foreground/75">Отметьте присутствие — основатель подтвердит</p>
      </header>
      <div className="space-y-4 px-4 pt-4">
        {(error || loadError) && <Card><CardContent className="p-4 text-sm text-muted-foreground">{error || explain(loadError!)}{!data && <Button variant="link" onClick={() => void cache.invalidateQueries({ queryKey: residentQueryKey(account, 'get_resident_checkins') })}>Повторить</Button>}</CardContent></Card>}
        {!data && !error && !loadError && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
        {week && (
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Моя тренировочная неделя</h2>
                <span className="text-lg font-bold text-primary">{week.done}/3</span>
              </div>
              {week.missing.length > 0 && <p className="text-xs text-muted-foreground">Неделя не настроена полностью: {week.missing.map(k => TRAINING_LABELS[k]).join(', ')}. Требуется решение основателя.</p>}
              {week.slots.map(slot => <section key={slot.kind}>
                <h3 className="text-sm font-semibold">{TRAINING_LABELS[slot.kind]}{slot.confirmed ? ' · зачтено' : ''}</h3>
                {slot.planned.length ? slot.planned.map(renderEvent) : <p className="text-xs text-muted-foreground">Нет в календаре</p>}
              </section>)}
              <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <h3 className="col-span-2 font-semibold">Подтверждённые посещения за последние 12 недель</h3>
                <span>Полных недель подряд: <b className="text-foreground">{streak}</b></span>
                <span>Тренировок: <b className="text-foreground">{totals.total}</b></span>
                {TRAINING_KINDS.map(k => <span key={k}>{TRAINING_LABELS[k]}: <b className="text-foreground">{totals[k]}</b></span>)}
              </div>
              {rewards && (
                <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                  <h3 className="col-span-2 font-semibold">Начисления за всё время</h3>
                  <span>Баллы резидента: <b className="text-foreground">{rewards.points_total}</b></span>
                  <span>Бонусы за полную неделю: <b className="text-foreground">{rewards.week_bonuses}</b></span>
                  <span>Коины за тренировки: <b className="text-foreground">{rewards.coins_from_awards}</b></span>
                  <span>Тренировок с начислением: <b className="text-foreground">{rewards.trainings_confirmed}</b></span>
                </div>
              )}
            </CardContent>
          </Card>
        )}
        {recentOutsideWeek.length > 0 && <section className="space-y-2"><h2 className="font-semibold">Недавние занятия других недель</h2>{recentOutsideWeek.map(renderEvent)}</section>}
        {weeks.length > 0 && <section className="space-y-2"><h2 className="font-semibold">История недель</h2>{weeks.map(w => <div key={w} className="flex justify-between border-b border-border py-2 text-sm"><span>{fmt(`${w}T09:00:00Z`).split(',').slice(0, 2).join(',')}</span><span>{weekProgress(events, w).done}/3</span></div>)}</section>}
        {data && (
          <div className="space-y-2">
            <h2 className="font-semibold">Мои мероприятия клуба</h2>
            {!own.length && <p className="text-sm text-muted-foreground">Нет записей или броней на отдельные мероприятия клуба.</p>}
            {own.map(e => {
              const st = attendanceStatus(e);
              return (
                <Card key={e.schedule_id}>
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold">{e.theme || e.title}</p>
                      <p className="text-xs text-muted-foreground">{e.title} · {fmt(e.start_time)}</p>
                    </div>
                    <Badge className="max-w-[50%] whitespace-normal text-right" variant={statusVariant(st)}>{clubEventStatus(e)}</Badge>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

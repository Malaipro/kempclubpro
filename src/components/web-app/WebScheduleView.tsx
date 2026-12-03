import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, MapPin } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAppApi } from '@/components/app-shared/apiAdapter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usesClubCalendar, isFreeRegularTraining } from './clubBooking';
import { PAID_BOOKINGS_ENABLED, bookingGate, parsePaidMeta, type PaidMeta } from './paidBooking';
import { PaidBookingCard } from './PaidBookingCard';
import { attendanceStatus, isTraining, STATUS_LABELS, type ResidentEvent } from './residentCheckins';
import { residentRefreshOptions } from './useResidentQuery';

interface ScheduleItem {
  id: string;
  title: string;
  activity_type: string;
  description: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
  max_participants: number | null;
  booked_count: number;
  booked: boolean;
  club_kind?: string | null;
  booking_mode?: string | null;
  attendance?: Pick<ResidentEvent, 'attended' | 'self_marked_at' | 'attended_marked_at' | 'is_active'>;
}

interface ScheduleResponse {
  found: boolean;
  schedule: ScheduleItem[];
  error?: string;
}
type ScheduleHistory = { now: string; events: (ScheduleItem & NonNullable<ScheduleItem['attendance']>)[] };

const moscowDate = (iso: string) => new Date(new Date(iso).getTime() + 3 * 60 * 60 * 1000);
const dateKey = (iso: string) => moscowDate(iso).toISOString().slice(0, 10);
const formatTime = (iso: string) => moscowDate(iso).toLocaleTimeString('ru-RU', {
  hour: '2-digit', minute: '2-digit', timeZone: 'UTC',
});
const formatDate = (iso: string) => moscowDate(iso).toLocaleDateString('ru-RU', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});

export const WebScheduleView: React.FC<{ status: string | null; focusEventId?: string | null; account: string; resident: boolean }> = ({ status, focusEventId = null, account, resident }) => {
  const { callApi } = useAppApi();
  const clubCalendar = usesClubCalendar(status);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(focusEventId);
  const { data: calendar, error: loadError, refetch } = useQuery({
    queryKey: ['web-calendar', account, resident, clubCalendar],
    ...(resident ? residentRefreshOptions : { refetchOnWindowFocus: false, retry: false }),
    queryFn: async () => {
      const session = { expected_account: account };
      const [response, history, paidMeta] = await Promise.all([
        callApi<ScheduleResponse>(clubCalendar ? 'get_club_schedule' : 'get_schedule', { ...session, days: 90 }),
        resident ? callApi<ScheduleHistory>('get_resident_schedule_history', session) : null,
        PAID_BOOKINGS_ENABLED && clubCalendar
          ? callApi<unknown>('get_paid_events', session).then(parsePaidMeta, () => parsePaidMeta(null))
          : { status: 'loading' } as PaidMeta,
      ]);
      if (!response || !response.found) throw new Error(response?.error ?? 'Расписание недоступно');
      return { upcoming: Array.isArray(response.schedule) ? response.schedule : [], history, paidMeta };
    },
  });
  const load = useCallback(async () => { await refetch(); }, [refetch]);
  const paidMeta: PaidMeta = calendar?.paidMeta ?? { status: 'loading' };
  const displayError = error ?? loadError?.message;

  const readyForFocus = !!calendar;
  const hasFocusedEvent = !!focusEventId && !!(calendar?.upcoming.some(item => item.id === focusEventId)
    || calendar?.history?.events.some(item => item.id === focusEventId));
  useEffect(() => {
    if (!focusEventId || !readyForFocus) return;
    if (!hasFocusedEvent) return;
    setExpandedId(focusEventId);
    const frame = requestAnimationFrame(() => document.getElementById(`event-${focusEventId}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    return () => cancelAnimationFrame(frame);
  }, [focusEventId, readyForFocus, hasFocusedEvent]);

  const updateBooking = async (action: 'book_session' | 'cancel_booking', id: string) => {
    const item = calendar?.upcoming.find(item => item.id === id);
    if (!clubCalendar || !item || isFreeRegularTraining(item) || bookingGate(id, paidMeta).kind !== 'free') return;
    setBusyId(id);
    setError(null);
    try {
      const result = await callApi<{ ok?: boolean; error?: string }>(action, { schedule_id: id });
      if (result.ok === false) throw new Error(result.error ?? 'Операция не выполнена');
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setError(msg.includes('paid_event_requires_verified_booking') ? 'Это платное мероприятие: запись появится после подтверждения предоплаты' : msg || 'Операция не выполнена');
    } finally {
      setBusyId(null);
    }
  };

  const groups = useMemo(() => {
    const result = new Map<string, ScheduleItem[]>();
    const upcoming = calendar?.upcoming ?? [];
    const upcomingIds = new Set(upcoming.map(item => item.id));
    const past = (calendar?.history?.events ?? []).filter(item => !upcomingIds.has(item.id))
      .map(item => ({ ...item, attendance: item }));
    const today = dateKey(calendar?.history?.now ?? new Date().toISOString());
    const items = [...upcoming, ...past];
    for (const item of items) {
      const key = dateKey(item.start_time);
      result.set(key, [...(result.get(key) ?? []), item]);
    }
    const dates = [...result.entries()];
    if (!resident) return [{ label: '', dates }];
    return [
      { label: 'Сегодня', dates: dates.filter(([d]) => d === today).map(([d, rows]): [string, ScheduleItem[]] =>
        [d, rows.sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time))]) },
      { label: 'Предстоящие', dates: dates.filter(([d]) => d > today) },
      { label: 'Прошедшие', dates: dates.filter(([d]) => d < today).sort(([a], [b]) => b.localeCompare(a)) },
    ];
  }, [calendar, resident]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="app-section-header px-4 pb-6 pt-8 text-center text-primary-foreground">
        <CalendarDays className="mx-auto mb-2 h-6 w-6" />
        <h1 className="text-xl font-bold text-primary-foreground">{clubCalendar ? 'Календарь клуба' : 'Расписание интенсива'}</h1>
      </header>

      <div className="space-y-5 px-4 pt-4">
        {(displayError || (focusEventId && readyForFocus && !hasFocusedEvent)) && (
          <div className="space-y-2 text-center">
            <p className="text-sm text-destructive">{displayError ?? 'Мероприятие недоступно'}</p>
            {loadError && <Button variant="outline" size="sm" onClick={() => void load()}>Повторить</Button>}
          </div>
        )}
        {!calendar && !displayError && <p className="pt-10 text-center text-sm text-muted-foreground">Загрузка расписания...</p>}
        {!resident && calendar?.upcoming.length === 0 && <p className="pt-10 text-center text-sm text-muted-foreground">Ближайших занятий нет</p>}

        {groups.map(({ label, dates }) => <section key={label} className="space-y-3">
          {label && <h2 className="text-base font-semibold">{label}</h2>}
          {label && !dates.length && calendar && <p className="text-sm text-muted-foreground">Нет мероприятий</p>}
          {dates.map(([key, items]) => (
          <section key={key}>
            <p className="mb-3 text-xs font-semibold uppercase text-muted-foreground">{formatDate(items[0].start_time)}</p>
            <div className="space-y-3">
              {items.map((item) => {
                const expanded = expandedId === item.id;
                const gate = clubCalendar ? bookingGate(item.id, paidMeta) : null;
                const full = item.max_participants !== null && item.booked_count >= item.max_participants;
                const started = resident && (item.attendance !== undefined || Date.parse(item.start_time) <= Date.now());
                const status = item.attendance ? attendanceStatus(item.attendance) : null;
                return (
                  <Card key={item.id} id={`event-${item.id}`} className="overflow-hidden border-l-4 border-l-primary">
                    <Button
                      variant="ghost"
                      type="button"
                      className="flex h-auto w-full items-center gap-3 rounded-none px-4 py-3 text-left"
                      onClick={() => setExpandedId(expanded ? null : item.id)}
                    >
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {formatTime(item.start_time)}–{formatTime(item.end_time)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.title}
                        {item.attendance && (isTraining(item.club_kind ?? null) || item.attendance.is_active === false) && <span className="block text-xs font-normal text-muted-foreground">
                          {item.attendance.is_active === false && 'Отменено'}{item.attendance.is_active === false && status !== 'none' && ' · '}
                          {status && (item.attendance.is_active !== false || status !== 'none') ? STATUS_LABELS[status] : ''}
                        </span>}
                      </span>
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                    {expanded && (
                      <CardContent className="space-y-3 px-4 pb-4 pt-0">
                        {item.location && <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{item.location}</p>}
                        {item.description && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{item.description.replace('|||', '\n')}</p>}
                        {started || (clubCalendar && isFreeRegularTraining(item)) ? null : gate?.kind === 'paid' ? (
                          <PaidBookingCard info={gate.info} onChanged={load} />
                        ) : gate?.kind === 'blocked' ? (
                          <p className="rounded-md bg-muted px-3 py-2 text-center text-xs text-muted-foreground">{gate.reason}</p>
                        ) : clubCalendar && (item.booked ? (
                          <div className="space-y-2">
                            <p className="rounded-md bg-primary/10 px-3 py-2 text-center text-xs font-semibold text-primary">Вы записаны</p>
                            <Button variant="outline" className="w-full" disabled={busyId === item.id} onClick={() => void updateBooking('cancel_booking', item.id)}>
                              {busyId === item.id ? 'Отменяем...' : 'Отменить запись'}
                            </Button>
                          </div>
                        ) : (
                          <Button className="w-full" disabled={full || busyId === item.id} onClick={() => void updateBooking('book_session', item.id)}>
                            {full ? 'Мест нет' : busyId === item.id ? 'Записываем...' : 'Записаться'}
                          </Button>
                        ))}
                      </CardContent>
                    )}
                  </Card>
                );
              })}
            </div>
          </section>
          ))}
        </section>)}
      </div>
    </div>
  );
};

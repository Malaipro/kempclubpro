import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, MapPin } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppApi } from '@/components/app-shared/apiAdapter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usesClubCalendar, isFreeRegularTraining } from './clubBooking';
import { PAID_BOOKINGS_ENABLED, bookingGate, parsePaidMeta, type PaidMeta } from './paidBooking';
import { PaidBookingCard } from './PaidBookingCard';
import { attendanceLabel, attendanceStatus, canSelfMark, isTraining, SELF_MARK_WINDOW_MS, type SelfMarkEvent } from './residentCheckins';
import { residentRefreshOptions } from './useResidentQuery';

type CalendarAttendance = Pick<SelfMarkEvent,
  'schedule_type' | 'registered' | 'attended' | 'self_marked_at' | 'attended_marked_at' | 'is_active'>
  & { points_awarded: number | null };

interface ScheduleItem {
  id: string;
  title: string;
  activity_type?: string;
  description: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
  max_participants?: number | null;
  booked_count?: number;
  booked?: boolean;
  club_kind?: string | null;
  booking_mode?: SelfMarkEvent['booking_mode'] | null;
  attendance?: CalendarAttendance;
}

interface ScheduleResponse {
  found: boolean;
  schedule: ScheduleItem[];
  error?: string;
}
type ScheduleHistory = { now: string; activity_start: string; events: (ScheduleItem & CalendarAttendance)[] };
type CalendarSection = 'Сегодня' | 'Предстоящие' | 'Прошедшие';
const SECTIONS: CalendarSection[] = ['Сегодня', 'Предстоящие', 'Прошедшие'];

function eventForAttendance(item: ScheduleItem): SelfMarkEvent {
  return {
    start_time: item.start_time, club_kind: item.club_kind ?? null, booking_mode: item.booking_mode ?? undefined,
    schedule_type: 'club', is_active: true, registered: item.booked === true,
    attended: false, attended_marked_at: null, self_marked_at: null, ...item.attendance,
  };
}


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
  const cache = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(focusEventId);
  const [section, setSection] = useState<CalendarSection>('Сегодня');
  const [clock, setClock] = useState(() => performance.now());
  const { data: calendar, error: loadError, refetch } = useQuery({
    queryKey: ['resident-web', account, 'calendar', resident, clubCalendar],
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
      return { upcoming: Array.isArray(response.schedule) ? response.schedule : [], history, paidMeta, receivedAt: performance.now() };
    },
  });
  const load = useCallback(async () => { await refetch(); }, [refetch]);
  const paidMeta: PaidMeta = calendar?.paidMeta ?? { status: 'loading' };
  const displayError = error ?? loadError?.message;

  const readyForFocus = !!calendar;
  const items = useMemo(() => {
    const upcoming = calendar?.upcoming ?? [];
    const upcomingIds = new Set(upcoming.map(item => item.id));
    const history = calendar?.history;
    const byId = new Map(history?.events.map(event => [event.id, event]));
    // A reviewed training can have moved into the future; keep its decision but use the upcoming slot.
    const withAttendance = upcoming.map(item => ({ ...item, attendance: byId.get(item.id) }));
    const past = history ? history.events
      .filter(item => !upcomingIds.has(item.id) && Date.parse(item.start_time) <= Date.parse(history.now))
      .map(item => ({ ...item, attendance: item })) : [];
    return [...withAttendance, ...past];
  }, [calendar]);
  const serverTime = calendar?.history && Date.parse(calendar.history.now);
  const nowMs = serverTime == null || !calendar ? null : serverTime + Math.max(0, performance.now() - calendar.receivedAt);
  const today = dateKey(nowMs === null ? new Date().toISOString() : new Date(nowMs).toISOString());
  const focusDay = items.find(item => item.id === focusEventId)?.start_time;
  const focusDate = focusDay ? dateKey(focusDay) : null;

  useEffect(() => {
    if (!focusEventId || !focusDate) return;
    setSection(focusDate === today ? 'Сегодня' : focusDate > today ? 'Предстоящие' : 'Прошедшие');
    setExpandedId(focusEventId);
    const frame = requestAnimationFrame(() => document.getElementById(`event-${focusEventId}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    return () => cancelAnimationFrame(frame);
  }, [focusEventId, focusDate, today]);

  useEffect(() => {
    if (serverTime == null || !calendar) return;
    const now = serverTime + Math.max(0, performance.now() - calendar.receivedAt);
    const midnight = Date.parse(`${today}T00:00:00+03:00`) + 86400000;
    let next = midnight > now ? midnight : Infinity;
    for (const item of items) {
      const event = eventForAttendance(item);
      if (event.is_active === false || attendanceStatus(event) !== 'none'
        || (!event.registered && !isFreeRegularTraining(event))) continue;
      const start = Date.parse(event.start_time);
      const expiry = start + SELF_MARK_WINDOW_MS + 1;
      if (start > now) next = Math.min(start, next);
      else if (expiry > now) next = Math.min(expiry, next);
    }
    // Long waits are covered by the existing active-screen polling.
    if (next - now > residentRefreshOptions.refetchInterval) return;
    const timer = window.setTimeout(() => setClock(performance.now()), next - now + 5);
    return () => window.clearTimeout(timer);
  }, [calendar, clock, items, serverTime, today]);

  const mark = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    setError(null);
    try {
      await callApi('request_attendance', { schedule_id: id, expected_account: account });
      await cache.invalidateQueries({ queryKey: ['resident-web', account] });
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message === 'mark_window_closed' ? 'Срок отметки (7 дней) истёк.'
        : message === 'event_not_started' ? 'Отметиться можно после начала мероприятия.'
        : 'Не удалось отправить отметку. Обновите расписание и повторите.');
      await load();
    } finally {
      setBusyId(null);
    }
  };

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

  const dates = useMemo(() => {
    const result = new Map<string, ScheduleItem[]>();
    for (const item of items) {
      const key = dateKey(item.start_time);
      if (resident && (section === 'Сегодня' ? key !== today : section === 'Предстоящие' ? key <= today : key >= today)) continue;
      const group = result.get(key);
      if (group) group.push(item);
      else result.set(key, [item]);
    }
    const groups = [...result.entries()];
    if (!resident) return groups;
    groups.sort(([a], [b]) => section === 'Прошедшие' ? b.localeCompare(a) : a.localeCompare(b));
    for (const [, rows] of groups) {
      rows.sort((a, b) => section === 'Прошедшие'
        ? Date.parse(b.start_time) - Date.parse(a.start_time) : Date.parse(a.start_time) - Date.parse(b.start_time));
    }
    return groups;
  }, [items, resident, section, today]);

  const now = nowMs === null ? null : new Date(nowMs);
  const pastMarks = now ? items.filter(item =>
    dateKey(item.start_time) < today && canSelfMark(eventForAttendance(item), now)).length : 0;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="app-section-header px-4 pb-6 pt-8 text-center text-primary-foreground">
        <CalendarDays className="mx-auto mb-2 h-6 w-6" />
        <h1 className="text-xl font-bold text-primary-foreground">{clubCalendar ? 'Календарь клуба' : 'Расписание интенсива'}</h1>
      </header>

      <div className="space-y-5 px-4 pt-4">
        {(displayError || (focusEventId && readyForFocus && !focusDate)) && (
          <div className="space-y-2 text-center">
            <p className="text-sm text-destructive">{displayError ?? 'Мероприятие недоступно'}</p>
            {loadError && <Button variant="outline" size="sm" onClick={() => void load()}>Повторить</Button>}
          </div>
        )}
        {!calendar && !displayError && <p className="pt-10 text-center text-sm text-muted-foreground">Загрузка расписания...</p>}
        {!resident && calendar?.upcoming.length === 0 && <p className="pt-10 text-center text-sm text-muted-foreground">Ближайших занятий нет</p>}

        {resident && <nav className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" aria-label="Период расписания">
          {SECTIONS.map(label => <Button type="button" key={label} size="sm" variant={section === label ? 'secondary' : 'ghost'}
            aria-pressed={section === label} onClick={() => setSection(label)} className="gap-1 px-1">
            {label}
            {label === 'Прошедшие' && pastMarks > 0 && <span
              aria-label={`Доступно отметок: ${pastMarks}`}
              className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{pastMarks}</span>}
          </Button>)}
        </nav>}
        {resident && !dates.length && calendar && <p className="text-sm text-muted-foreground">Нет мероприятий</p>}
        <section className="space-y-3" aria-label={resident ? section : undefined}>
          {dates.map(([key, items]) => (
          <section key={key}>
            <p className="mb-3 text-xs font-semibold uppercase text-muted-foreground">{formatDate(items[0].start_time)}</p>
            <div className="space-y-3">
              {items.map((item) => {
                const expanded = expandedId === item.id;
                const gate = clubCalendar ? bookingGate(item.id, paidMeta) : null;
                const full = item.max_participants != null && (item.booked_count ?? 0) >= item.max_participants;
                const attendance = now ? eventForAttendance(item) : null;
                const started = !!now && (Date.parse(item.start_time) <= now.getTime()
                  || (attendance && attendanceStatus(attendance) !== 'none'));
                const markAvailable = !!attendance && !!now && canSelfMark(attendance, now);
                const label = attendance && now && (isTraining(attendance.club_kind) || attendance.registered || !attendance.is_active)
                  ? attendanceLabel(attendance, now) : null;
                const points = attendance && attendanceStatus(attendance) === 'confirmed' && isFreeRegularTraining(item)
                  ? item.attendance?.points_awarded : null;
                const archived = item.attendance && calendar?.history
                  && Date.parse(item.start_time) < Date.parse(calendar.history.activity_start);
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
                        {label && !markAvailable && <span className="block text-xs font-normal text-muted-foreground">
                          {label}{points && points > 0 ? ` · +${points} баллов` : ''}{archived ? ' · Архив' : ''}
                        </span>}
                      </span>
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                    {markAvailable && <div className="px-4 pb-3">
                      <Button size="sm" type="button" disabled={busyId !== null} onClick={() => void mark(item.id)}>
                        {busyId === item.id ? 'Отправляем…' : 'Я был'}
                      </Button>
                    </div>}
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
        </section>
      </div>
    </div>
  );
};

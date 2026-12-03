export type AttendanceStatus = 'none' | 'pending' | 'confirmed' | 'absent';
export type TrainingKind = 'training_bjj' | 'training_ofp' | 'training_kick';
export const TRAINING_KINDS: TrainingKind[] = ['training_bjj', 'training_ofp', 'training_kick'];
export const TRAINING_LABELS: Record<TrainingKind, string> = {
  training_bjj: 'БЖЖ', training_ofp: 'ОФП', training_kick: 'Кикбоксинг',
};
export const STATUS_LABELS: Record<AttendanceStatus, string> = {
  none: 'Не отмечался', pending: 'Ожидает подтверждения', confirmed: 'Подтверждено', absent: 'Не был',
};

export type ResidentEvent = {
  schedule_id: string;
  title: string;
  theme: string | null;
  start_time: string;
  club_kind: string | null;
  week_start: string;
  registered: boolean;
  attended: boolean;
  self_marked_at: string | null;
  attended_marked_at: string | null;
  booking_mode?: 'free' | 'paid';
  schedule_type?: 'club' | 'intensive';
  is_active?: boolean;
  booking_status?: string | null;
  booking_id?: string | null;
};

/** attended=false — значение по умолчанию; без решения основателя это НЕ «Не был». */
export function attendanceStatus(e: Pick<ResidentEvent, 'attended' | 'self_marked_at' | 'attended_marked_at'>): AttendanceStatus {
  if (e.attended_marked_at) return e.attended ? 'confirmed' : 'absent';
  return e.self_marked_at ? 'pending' : 'none';
}

export type SelfMarkEvent = Pick<ResidentEvent,
  'start_time' | 'booking_mode' | 'schedule_type' | 'club_kind' | 'is_active' | 'registered' |
  'attended' | 'attended_marked_at' | 'self_marked_at'>;

export const SELF_MARK_WINDOW_MS = 7 * 86400000;

export function canSelfMark(e: SelfMarkEvent, now: Date): boolean {
  const start = new Date(e.start_time).getTime();
  const freeTraining = e.booking_mode === 'free' && e.schedule_type === 'club'
    && e.is_active === true && isTraining(e.club_kind);
  return e.is_active !== false && (e.registered || freeTraining) && attendanceStatus(e) === 'none'
    && start <= now.getTime() && start >= now.getTime() - SELF_MARK_WINDOW_MS;
}

export type WeekSlot = { kind: TrainingKind; planned: ResidentEvent[]; confirmed: boolean };
export type WeekProgress = { week_start: string; slots: WeekSlot[]; done: number; full: boolean; missing: TrainingKind[] };

export const isTraining = (k: string | null): k is TrainingKind => TRAINING_KINDS.includes(k as TrainingKind);

export function ownClubEvents(events: ResidentEvent[]): ResidentEvent[] {
  return events.filter(e => !isTraining(e.club_kind) && (e.registered || !!e.booking_id));
}

const BOOKING_LABELS: Record<string, string> = {
  registered: 'Вы записаны', hold: 'Место удерживается', pending_review: 'Оплата на проверке',
  confirmed: 'Бронь подтверждена', cancelled: 'Бронь отменена', expired: 'Бронь истекла', rejected: 'Бронь отклонена',
};
export function clubEventStatus(e: ResidentEvent): string {
  const attendance = attendanceStatus(e);
  if (attendance !== 'none') return STATUS_LABELS[attendance];
  return e.booking_status ? BOOKING_LABELS[e.booking_status] ?? e.booking_status : e.registered ? 'Вы записаны' : 'Статус недоступен';
}

/** Цель недели — по конкретным плановым занятиям календаря; отсутствующее занятие не засчитывается и не снимается. */
export function weekProgress(events: ResidentEvent[], weekStart: string): WeekProgress {
  const slots = TRAINING_KINDS.map(kind => {
    const planned = events
      .filter(e => e.week_start === weekStart && e.club_kind === kind)
      .sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time));
    return { kind, planned, confirmed: planned.some(e => attendanceStatus(e) === 'confirmed') };
  });
  const done = slots.filter(s => s.confirmed).length;
  return { week_start: weekStart, slots, done, full: done === 3, missing: slots.filter(s => !s.planned.some(e => e.is_active !== false || attendanceStatus(e) === 'confirmed')).map(s => s.kind) };
}

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Подряд полные недели: текущая засчитывается, только если уже полная; иначе считаем от прошлой. */
export function fullWeekStreak(events: ResidentEvent[], currentWeek: string): number {
  let week = weekProgress(events, currentWeek).full ? currentWeek : addDays(currentWeek, -7);
  let streak = 0;
  while (weekProgress(events, week).full) { streak += 1; week = addDays(week, -7); }
  return streak;
}

export function trainingTotals(events: ResidentEvent[]): Record<TrainingKind, number> & { total: number } {
  const totals = { training_bjj: 0, training_ofp: 0, training_kick: 0, total: 0 };
  events.forEach(e => {
    if (isTraining(e.club_kind) && attendanceStatus(e) === 'confirmed') { totals[e.club_kind] += 1; totals.total += 1; }
  });
  return totals;
}

export function formatActivityStart(start: string): string {
  return 'С ' + new Date(start).toLocaleDateString('ru-RU', {
    timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', year: 'numeric',
  }).replace(/ г\.$/, '');
}

export function eventsInActivityPeriod(events: ResidentEvent[], start: string): ResidentEvent[] {
  const cutoff = Date.parse(start);
  return events.filter(event => Date.parse(event.start_time) >= cutoff);
}

export function attendanceLabel(event: SelfMarkEvent, now: Date): string {
  if (event.is_active === false) return 'Отменено';
  const status = attendanceStatus(event);
  if (status === 'none' && Date.parse(event.start_time) > now.getTime()) return 'Предстоит';
  return STATUS_LABELS[status];
}

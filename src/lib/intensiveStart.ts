import { MSK_OFFSET_MS } from './mskTime';

export function moscowCalendarDay(date: Date): string {
  return new Date(date.getTime() + MSK_OFFSET_MS).toISOString().slice(0, 10);
}

/** A stream stores a calendar day. Use Moscow midnight only as the countdown boundary. */
export function parseMoscowDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const date = new Date(`${value}T00:00:00+03:00`);
  if (!Number.isFinite(date.getTime()) || moscowCalendarDay(date) !== value) return null;
  return date;
}

export function selectIntensiveStart(
  streams: readonly { start_date: string }[],
  today: string,
): string | null {
  if (streams.length !== 1) return null;
  const { start_date: startDate } = streams[0];
  return startDate >= today && parseMoscowDate(startDate) ? startDate : null;
}

export function formatMoscowDay(date: Date): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Moscow',
  }).format(date);
}

export function timeLeftUntil(targetTime: number, now: number) {
  const diff = Math.max(0, targetTime - now);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

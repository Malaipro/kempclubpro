import { isPromoDuplicate, type PromoAttribution } from './promo';

// Отправка заявки на пробную тренировку. Чистая логика без React и DOM:
// успехом считается только ответ сервера с идентификатором сохранённой заявки.
export const TRIAL_SUBMIT_URL = 'https://wfjvjvbjjxcgkaolkgdq.supabase.co/functions/v1/submit-application';
export const TRIAL_GOAL = 'kemp_trial_success';
export const METRIKA_ID = 105195673;

export type TrialOutcome = 'success' | 'duplicate' | 'rate_limited' | 'invalid_phone' | 'failed' | 'network' | 'busy';

export interface TrialPayload {
  source: 'trial';
  name: string;
  phone: string;
  utm_data?: Record<string, string>;
  hp_field: string;
  promo?: PromoAttribution;
}

type FetchLike = (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>;

/** Заявка сохранена только когда сервер вернул её id; любой другой ответ успехом не является. */
export const isSavedApplication = (ok: boolean, body: unknown): boolean => {
  const id = (body as { id?: unknown } | null)?.id;
  return ok && (typeof id === 'string' || typeof id === 'number') && String(id).length > 0;
};

/** Возвращает функцию отправки, которая не допускает параллельных запросов. */
export const createTrialSubmitter = (fetchImpl: FetchLike) => {
  let inFlight = false;
  return async (payload: TrialPayload): Promise<TrialOutcome> => {
    if (inFlight) return 'busy';
    inFlight = true;
    try {
      const res = await fetchImpl(TRIAL_SUBMIT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 429) return 'rate_limited';
      const body = await res.json().catch(() => ({}));
      if (!res.ok && body?.error === 'invalid_phone') return 'invalid_phone';
      if (!isSavedApplication(res.ok, body)) return 'failed';
      return isPromoDuplicate(body) ? 'duplicate' : 'success';
    } catch {
      return 'network';
    } finally {
      inFlight = false;
    }
  };
};

type Ym = (id: number, action: string, goal: string) => void;

/** Цель в Метрике отправляется только для сохранённой заявки. */
export const reportTrialGoal = (outcome: TrialOutcome, ym: Ym | undefined): boolean => {
  if (outcome !== 'success' || !ym) return false;
  try {
    ym(METRIKA_ID, 'reachGoal', TRIAL_GOAL);
    return true;
  } catch {
    return false;
  }
};

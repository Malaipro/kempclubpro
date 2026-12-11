export const PROMO_BUCKET = 'kemp-promo';
export const PROMO_METRIKA_ID = 105195673;
export const UTM_RULE_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
export type PromoKind = 'club_intro' | 'trial_training';
export type PromoCTA = 'primary' | 'secondary';
export type PromoAttribution = { view_id: string; cta: PromoCTA };
export type PromoChoice = PromoAttribution & { kind: PromoKind };
export type PromoTrigger = 'immediate' | 'delay' | 'scroll' | 'either';
export type PromoFrequency = 'visit' | 'interval' | 'campaign';
export type PromoCampaign = {
  id: string; name: string; eyebrow: string; title: string; subtitle: string; description: string;
  event_name: string; event_date: string | null; image_path: string | null; image_alt: string;
  primary_label: string; primary_kind: PromoKind | null; secondary_label: string; secondary_kind: PromoKind | null;
  trigger_mode: PromoTrigger; frequency_mode: PromoFrequency;
  starts_at: string | null; ends_at: string | null; delay_seconds: number; scroll_percent: number; frequency_hours: number;
  audience: 'all' | 'yandex' | 'unmarked' | 'utm'; utm_rules: Partial<Record<typeof UTM_RULE_KEYS[number], string[]>>;
  yclid_rule: boolean | null; priority: number; enabled: boolean; activated_at: string | null;
  archived_at: string | null; updated_at: string;
};
export type PromoOffer = Pick<PromoCampaign, 'id' | 'eyebrow' | 'title' | 'subtitle' | 'description' | 'event_name' |
  'event_date' | 'image_path' | 'image_alt' | 'primary_label' | 'primary_kind' | 'secondary_label' | 'secondary_kind' |
  'trigger_mode' | 'delay_seconds' | 'scroll_percent' | 'ends_at'>;
export type PromoStats = {
  id: string; views: number; unique_views: number; closes: number; primary_clicks: number; secondary_clicks: number;
  form_opens: number; leads: number; trial_training: number; club_intro: number;
  sources: { source: string; leads: number }[];
};

export const isPromoDuplicate = (body: unknown) =>
  (body as { promo_duplicate?: unknown } | null)?.promo_duplicate === true;

export function promoGoal(goal: 'promo_view' | 'promo_close' | 'promo_club_intro_click' | 'promo_trial_click' |
  'promo_form_open' | 'promo_lead_success') {
  try {
    (window as Window & { ym?: (id: number, action: string, goal: string) => void }).ym?.(PROMO_METRIKA_ID, 'reachGoal', goal);
  } catch { /* Analytics must never interrupt the form or site. */ }
}

export const moscowInput = (value: string | null) =>
  value ? new Date(new Date(value).getTime() + 3 * 3600_000).toISOString().slice(0, 16) : '';
export const fromMoscowInput = (value: string) => value ? new Date(value + '+03:00').toISOString() : null;

export function describePromoSchedule(campaign: Pick<PromoCampaign,
  'trigger_mode' | 'delay_seconds' | 'scroll_percent' | 'frequency_mode' | 'frequency_hours' | 'enabled'>) {
  const { trigger_mode, delay_seconds, scroll_percent, frequency_mode, frequency_hours, enabled } = campaign;
  const time = delay_seconds >= 60 && delay_seconds % 60 === 0 ? `${delay_seconds / 60} мин` : `${delay_seconds} сек`;
  const appearance = {
    immediate: 'сразу при входе на сайт',
    delay: `через ${time} после входа`,
    scroll: `после прокрутки ${scroll_percent}% страницы`,
    either: `через ${time} или после прокрутки ${scroll_percent}% страницы`,
  }[trigger_mode];
  const interval = { 24: 'сутки', 72: 'три дня', 168: 'неделю' }[frequency_hours] ?? `${frequency_hours} ч`;
  const repeat = frequency_mode === 'campaign' ? 'Один показ за кампанию в этом браузере.'
    : frequency_mode === 'visit' ? 'Один показ за посещение, в том числе при перезагрузке вкладки.'
    : `Повторный показ — не раньше чем через ${interval} и при новом посещении.`;
  return `Предложение появится ${appearance}. ${repeat}${enabled ? '' : ' Сейчас кампания выключена.'}`;
}

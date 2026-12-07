// Источник заявки для карточки в кабинете: только известные метки, значения — как текст.
export interface AttributionSource {
  utm_data?: unknown;
  referrer?: string | null;
  landing_page?: string | null;
}

export interface AttributionRow { key: string; label: string; value: string; }

const UTM_LABELS: Array<[string, string]> = [
  ['utm_source', 'Источник'],
  ['utm_medium', 'Канал'],
  ['utm_campaign', 'Кампания'],
  ['utm_content', 'Объявление'],
  ['utm_term', 'Ключевая фраза'],
  ['yclid', 'yclid'],
];

const text = (v: unknown): string => (typeof v === 'string' ? v.trim().slice(0, 500) : '');

export const describeAttribution = (s: AttributionSource): AttributionRow[] => {
  const utm = s.utm_data && typeof s.utm_data === 'object' && !Array.isArray(s.utm_data)
    ? (s.utm_data as Record<string, unknown>)
    : {};
  const rows: AttributionRow[] = [];
  for (const [key, label] of UTM_LABELS) {
    const value = text(utm[key]);
    if (value) rows.push({ key, label, value });
  }
  // Отдельные колонки заявки важнее копий внутри utm_data.
  const referrer = text(s.referrer) || text(utm.referrer);
  const landing = text(s.landing_page) || text(utm.landing_page);
  if (referrer) rows.push({ key: 'referrer', label: 'Откуда пришёл', value: referrer });
  if (landing) rows.push({ key: 'landing_page', label: 'Страница входа', value: landing });
  return rows;
};

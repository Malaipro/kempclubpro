import { z } from 'zod';
import { getStoredUtm } from '@/lib/utmCapture';

export type V2LeadIntent = 'trial_training' | 'club_intro';
export type V2LeadFields = { name: string; phone: string; telegram: string; question: string; website: string };
export type V2LeadErrors = Partial<Record<keyof V2LeadFields, string>>;
export type V2LeadAttribution = {
  lead_intent: V2LeadIntent;
  utm_source?: string; utm_medium?: string; utm_campaign?: string;
  utm_content?: string; utm_term?: string; yclid?: string;
  landing_path: string; landing_page: string; referrer: string;
};

export const V2_DEMO_STATUS = 'Демонстрационный режим. Данные не отправлены';
export const emptyV2LeadFields = (): V2LeadFields => ({ name: '', phone: '', telegram: '', question: '', website: '' });

export function formatV2Phone(value: string): string {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('7') || digits.startsWith('8')) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  if (!digits) return '';
  let result = `+7 (${digits.slice(0, 3)}`;
  if (digits.length >= 3) result += ')';
  if (digits.length > 3) result += ` ${digits.slice(3, 6)}`;
  if (digits.length > 6) result += `-${digits.slice(6, 8)}`;
  if (digits.length > 8) result += `-${digits.slice(8, 10)}`;
  return result;
}

const nameSchema = z.string().trim().min(2, 'Введите имя: от 2 символов').max(100, 'Имя — не более 100 символов')
  .regex(/^[\p{L}\p{M} '\-]+$/u, 'Используйте буквы, пробел, дефис или апостроф');
const phoneSchema = z.string().regex(/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/, 'Введите 10 цифр телефона после +7');
const commonSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  website: z.string().max(0, 'Не удалось проверить форму. Закройте её и попробуйте снова.'),
});
const clubSchema = commonSchema.extend({
  telegram: z.string().trim().max(33, 'Telegram — не более 32 символов после @')
    .refine(value => !value || /^@?[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(value), 'Введите Telegram: @username (5–32 символа)'),
  question: z.string().trim().max(500, 'Вопрос — не более 500 символов'),
});

export function validateV2Lead(intent: V2LeadIntent, fields: V2LeadFields): V2LeadErrors {
  const parsed = (intent === 'club_intro' ? clubSchema : commonSchema).safeParse(fields);
  const errors: V2LeadErrors = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof V2LeadFields;
      if (!errors[key]) errors[key] = issue.message;
    }
  }
  return errors;
}

// Only campaign metadata is read. Form values never enter attribution, URLs or storage.
export function getV2LeadAttribution(intent: V2LeadIntent): V2LeadAttribution {
  const stored = getStoredUtm();
  const clip = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 255) : undefined;
  const page = (value: unknown) => {
    if (typeof value !== 'string') return '';
    try {
      const url = new URL(value);
      return /^https?:$/.test(url.protocol) ? `${url.origin}${url.pathname}`.slice(0, 500) : '';
    } catch { return ''; }
  };
  return {
    lead_intent: intent,
    utm_source: clip(stored?.utm_source), utm_medium: clip(stored?.utm_medium),
    utm_campaign: clip(stored?.utm_campaign), utm_content: clip(stored?.utm_content),
    utm_term: clip(stored?.utm_term), yclid: clip(stored?.yclid),
    landing_path: window.location.pathname.slice(0, 500),
    landing_page: page(stored?.landing_page) || page(window.location.href),
    referrer: page(stored?.referrer) || page(document.referrer),
  };
}
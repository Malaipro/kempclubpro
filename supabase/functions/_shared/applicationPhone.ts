export const APPLICATION_PHONE_ERROR = 'Введите российский номер в формате +7 900 000-00-00.';

/** Strict normalization for application submissions. Keep the SQL write guard in sync. */
export function normalizeApplicationPhone(input: unknown): string | null {
  if (typeof input !== 'string') return null;

  const compact = input.replace(/[ \t\r\n\f\v\u00a0\u202f()-]/g, '');
  const explicitCountryCode = compact.startsWith('+');
  const digits = explicitCountryCode ? compact.slice(1) : compact;

  if (/[^0-9]/.test(digits)) return null;
  if (digits.length === 10 && !explicitCountryCode) return '+7' + digits;
  if (digits.length !== 11) return null;
  if (digits.startsWith('7') || (!explicitCountryCode && digits.startsWith('8'))) {
    return '+7' + digits.slice(1);
  }
  return null;
}

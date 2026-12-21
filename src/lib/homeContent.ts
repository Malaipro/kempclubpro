export const HOME_CLUB_H1 = 'Мужской клуб КЭМП в Казани';
export const HOME_SLOGAN_LINES = ['МЕНЯЕШЬ СЕБЯ', 'МЕНЯЕТСЯ УРОВЕНЬ ТВОЕЙ ЖИЗНИ'] as const;
export const HOME_SLOGAN = `${HOME_SLOGAN_LINES[0]}. ${HOME_SLOGAN_LINES[1]}`;
export const HOME_TAGLINE = 'Мужское окружение. Дисциплина. Характер. Физическое и ментальное развитие.';
export const HOME_LEAD = '60-дневный интенсив — начало пути в закрытый мужской клуб.';

// Вариант B согласован владельцем 2026-12-21 и используется по умолчанию, включая сборку Amvera без env.
// Вариант A сохранён для сравнения и отката содержимого через VITE_HERO_VARIANT=slogan.
export const HOME_HERO_VARIANT = import.meta.env.VITE_HERO_VARIANT === 'slogan' ? 'slogan' : 'semantic';

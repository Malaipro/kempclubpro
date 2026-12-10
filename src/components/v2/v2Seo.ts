// SEO/GEO конфигурация КЭМП 2.0. Чистые данные: без DOM, сети и хранилищ.
// Режим 'draft' — закрытый маршрут разработки /v2 (без индексации).
// Режим 'home' — заготовка для будущей главной `/`; активируется только отдельным релизом
// переносом значений в index.html, сама страница в этом режиме <head> не трогает.

export type V2SeoMode = 'draft' | 'home';

export const V2_SEO_MODE: V2SeoMode = 'draft';

export const V2_SITE_URL = 'https://kempclub.pro/';
export const V2_SEO_TITLE = 'КЭМП — мужской клуб в Казани | Окружение, дисциплина, развитие';
export const V2_SEO_DESCRIPTION =
  'КЭМП — мужской клуб в Казани. Сильное окружение, дисциплина, физическое и ментальное развитие. Начни с 60-дневного интенсива или бесплатной тренировки.';

// Только подтверждённые владельцем сведения. Без реквизитов, рейтингов, наград, цен и дат.
export const V2_HOME_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SportsClub',
      '@id': `${V2_SITE_URL}#club`,
      name: 'КЭМП',
      alternateName: 'Клуб Эффективного Мужского Прогресса',
      url: V2_SITE_URL,
      logo: `${V2_SITE_URL}lovable-uploads/dc02efeb-43ee-450d-a695-096ffa5ee61c.png`,
      description: V2_SEO_DESCRIPTION,
      telephone: '+79673785151',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'ул. Павлюхина, 108б к2',
        addressLocality: 'Казань',
        addressRegion: 'Республика Татарстан',
        addressCountry: 'RU',
      },
      founder: {
        '@type': 'Person',
        name: 'Дмитрий Андреев',
        sameAs: ['https://t.me/Dmitriy116'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${V2_SITE_URL}#website`,
      name: 'КЭМП',
      url: V2_SITE_URL,
      inLanguage: 'ru-RU',
      publisher: { '@id': `${V2_SITE_URL}#club` },
    },
  ],
} as const;

export interface V2Head {
  /** true — страница сама подменяет метатеги на время показа; false — их задаёт index.html. */
  managedByPage: boolean;
  title: string;
  description: string;
  robots: string;
  /** null — собственный canonical не выставляется. */
  canonical: string | null;
  /** null — JSON-LD в страницу не вставляется. */
  jsonLd: typeof V2_HOME_JSON_LD | null;
}

export const getV2Head = (mode: V2SeoMode): V2Head =>
  mode === 'draft'
    ? { managedByPage: true, title: V2_SEO_TITLE, description: V2_SEO_DESCRIPTION, robots: 'noindex, nofollow', canonical: null, jsonLd: null }
    : { managedByPage: false, title: V2_SEO_TITLE, description: V2_SEO_DESCRIPTION, robots: 'index, follow', canonical: V2_SITE_URL, jsonLd: V2_HOME_JSON_LD };

/** Метатеги, которые страница подменяет в режиме Draft: [атрибут, ключ, значение]. */
export const getV2MetaOverrides = (head: V2Head): Array<['name' | 'property', string, string]> => [
  ['name', 'description', head.description],
  ['name', 'robots', head.robots],
  ['property', 'og:title', head.title],
  ['property', 'og:description', head.description],
  ['name', 'twitter:title', head.title],
  ['name', 'twitter:description', head.description],
];
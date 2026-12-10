// Истории участников. Чтобы заменить ролики на оптимизированные перед публикацией,
// достаточно поменять V2_STORIES_VIDEO_BASE или поле file — компоненты менять не нужно.
const V2_STORIES_VIDEO_BASE =
  'https://wfjvjvbjjxcgkaolkgdq.supabase.co/storage/v1/object/public/testimonials/';

/** Согласие на повторное использование материала на новом сайте. */
export type V2StoryConsent = 'CONSENT_UNKNOWN' | 'CONSENT_CONFIRMED';

export interface V2Story {
  id: string;
  name: string;
  /** Подпись в том виде, как она опубликована на действующем сайте. */
  role: string;
  videoSrc: string;
  /** Настоящий кадр ролика. Пока не добавлен: согласия не подтверждены, а репозиторий открыт. */
  poster?: string;
  consent: V2StoryConsent;
}

const story = (id: string, name: string, role: string, file: string, poster?: string): V2Story => ({
  id,
  name,
  role,
  videoSrc: V2_STORIES_VIDEO_BASE + file,
  poster,
  consent: 'CONSENT_UNKNOWN',
});

// Только пять видеоотзывов, уже опубликованных на kempclub.pro. Без цитат, оценок и достижений.
export const V2_STORIES: ReadonlyArray<V2Story> = [
  story('azat', 'Азат Миннулин', 'Участник и резидент клуба', 'Azat.mp4'),
  story('raushan', 'Раушан Габидуллин', 'Участник и резидент клуба', 'Raushan.mp4'),
  story('artur', 'Артур Гараев', 'Участник и резидент клуба', 'Artur.mp4'),
  story('anton', 'Антон Томилов', 'Участник и резидент клуба', 'Anton.mp4'),
  story('niyaz', 'Нияз Гараев', 'Участник', 'Niyaz.mp4'),
];
import { clubTrainingKind } from './clubRecurrence';

export const CLUB_EVENT_OPTIONS = [
  { value: 'BJJ', label: 'БЖЖ', kind: 'training_bjj' },
  { value: 'Кикбоксинг', label: 'Кикбоксинг', kind: 'training_kick' },
  { value: 'ОФП', label: 'ОФП', kind: 'training_ofp' },
  { value: 'Встреча клуба', label: 'Встреча клуба', kind: 'club_meeting' },
  { value: 'Баня', label: 'Баня', kind: 'banya' },
  { value: 'Спортивное мероприятие', label: 'Спортивное мероприятие', kind: 'sport' },
  { value: 'Визит к резиденту', label: 'Визит к резиденту', kind: 'excursion' },
  { value: 'Лекции', label: 'Лекции', kind: 'lecture' },
  { value: 'Мастермайнд', label: 'Мастермайнд', kind: 'mastermind' },
  { value: 'Краш-тест', label: 'Краш-тест', kind: 'crash_test' },
  { value: 'Совместный ужин', label: 'Совместный ужин', kind: 'other' },
  { value: 'Мастер-класс', label: 'Мастер-класс', kind: 'other' },
  { value: 'Выезд на природу', label: 'Выезд на природу', kind: 'other' },
  { value: 'Семейное мероприятие', label: 'Семейное мероприятие', kind: 'other' },
  { value: 'Выездное мероприятие', label: 'Выездное мероприятие', kind: 'other' },
] as const;

export function clubEventKindForSave(activity: string, previousActivity?: string) {
  if (activity === previousActivity) return undefined;
  return CLUB_EVENT_OPTIONS.find(option => option.value === activity)?.kind
    ?? clubTrainingKind(activity) ?? undefined;
}

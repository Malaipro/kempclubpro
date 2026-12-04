import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CLUB_EVENT_OPTIONS, clubEventKindForSave } from './clubEventKinds';

describe('club event form classifications', () => {
  it('sends the canonical types for activities with approved attendance rewards', () => {
    const expected = {
      BJJ: 'training_bjj',
      Кикбоксинг: 'training_kick',
      ОФП: 'training_ofp',
      'Встреча клуба': 'club_meeting',
      Баня: 'banya',
      'Спортивное мероприятие': 'sport',
      'Визит к резиденту': 'excursion',
      Лекции: 'lecture',
      Мастермайнд: 'mastermind',
      'Краш-тест': 'crash_test',
    };
    for (const [activity, kind] of Object.entries(expected)) {
      assert.ok(CLUB_EVENT_OPTIONS.some(option => option.value === activity));
      assert.equal(clubEventKindForSave(activity), kind);
    }
  });

  it('preserves an existing classification when the selected activity stays the same', () => {
    assert.equal(clubEventKindForSave('Краш-тест', 'Краш-тест'), undefined);
    assert.equal(clubEventKindForSave('Лекции', 'Краш-тест'), 'lecture');
    assert.equal(clubEventKindForSave('Мастер-класс'), 'other');
    assert.equal(clubEventKindForSave('Историческое название'), undefined);
  });
});

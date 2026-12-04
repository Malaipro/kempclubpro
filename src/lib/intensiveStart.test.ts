import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatMoscowDay, moscowCalendarDay, parseMoscowDate, selectIntensiveStart, timeLeftUntil } from './intensiveStart';

describe('intensive start date', () => {
  it('uses the Moscow calendar day and a consistent midnight boundary', () => {
    const start = parseMoscowDate('2028-03-01');
    assert.ok(start);
    assert.equal(start.toISOString(), '2028-02-29T21:00:00.000Z');
    assert.equal(formatMoscowDay(start), '1 марта');
    assert.equal(moscowCalendarDay(new Date('2028-02-29T20:59:59Z')), '2028-02-29');
    assert.equal(moscowCalendarDay(start), '2028-03-01');
  });

  it('rejects invalid calendar dates and values with a fabricated time', () => {
    for (const value of ['2026-02-29', '2028-02-30', '2028-2-29', '2028-02-29T10:00', '']) {
      assert.equal(parseMoscowDate(value), null, value);
    }
    assert.ok(parseMoscowDate('2028-02-29'));
  });

  it('shows only an unambiguous date on or after today', () => {
    const today = '2028-03-01';
    const current = { start_date: today };
    assert.equal(selectIntensiveStart([current], today), today);
    assert.equal(selectIntensiveStart([{ start_date: '2028-03-02' }], today), '2028-03-02');
    assert.equal(selectIntensiveStart([], today), null);
    assert.equal(selectIntensiveStart([current, current], today), null);
    assert.equal(selectIntensiveStart([{ start_date: '2028-02-29' }], today), null);
    assert.equal(selectIntensiveStart([{ start_date: '2028-04-31' }], today), null);
  });

  it('never counts below zero after the Moscow boundary', () => {
    const start = Date.parse('2028-02-29T21:00:00Z');
    assert.deepEqual(timeLeftUntil(start, start - 1000), { days: 0, hours: 0, minutes: 0, seconds: 1 });
    assert.deepEqual(timeLeftUntil(start, start + 1000), { days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});

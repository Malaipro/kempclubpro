import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describePromoSchedule } from './promo';

const defaults = {
  trigger_mode: 'either', delay_seconds: 20, scroll_percent: 40,
  frequency_mode: 'interval', frequency_hours: 24, enabled: false,
} as const;

describe('promo schedule summary', () => {
  it('explains default OR behavior and disabled status', () => {
    assert.equal(describePromoSchedule(defaults),
      'Предложение появится через 20 сек или после прокрутки 40% страницы. Повторный показ — не раньше чем через сутки и при новом посещении. Сейчас кампания выключена.');
  });

  it('ignores hidden settings for individual triggers', () => {
    assert.match(describePromoSchedule({ ...defaults, trigger_mode: 'immediate' }), /сразу при входе на сайт/);
    assert.doesNotMatch(describePromoSchedule({ ...defaults, trigger_mode: 'scroll' }), /20 сек/);
    const delay = describePromoSchedule({ ...defaults, trigger_mode: 'delay', delay_seconds: 120 });
    assert.doesNotMatch(delay, /40%/);
    assert.match(delay, /через 2 мин/);
  });

  it('keeps the original interval and explains visit and campaign limits', () => {
    assert.match(describePromoSchedule({ ...defaults, frequency_hours: 42 }), /через 42 ч/);
    assert.match(describePromoSchedule({ ...defaults, frequency_mode: 'visit' }), /при перезагрузке вкладки/);
    assert.match(describePromoSchedule({ ...defaults, frequency_mode: 'campaign' }), /Один показ за кампанию/);
  });
});

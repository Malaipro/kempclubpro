import { it } from 'node:test';
import assert from 'node:assert/strict';
import { describeAttribution } from './attribution';

it('shows utm tags, yclid, referrer and landing page of a synthetic application', () => {
  const rows = describeAttribution({
    utm_data: { utm_source: 'yandex', utm_medium: 'cpc', utm_campaign: 'kazan_test', yclid: '123', extra: 'x' },
    referrer: 'https://yandex.ru/',
    landing_page: 'https://kempclub.pro/?utm_source=yandex',
  });
  assert.deepEqual(rows.map((r) => [r.key, r.value]), [
    ['utm_source', 'yandex'],
    ['utm_medium', 'cpc'],
    ['utm_campaign', 'kazan_test'],
    ['yclid', '123'],
    ['referrer', 'https://yandex.ru/'],
    ['landing_page', 'https://kempclub.pro/?utm_source=yandex'],
  ]);
});

it('falls back to referrer and landing page stored inside utm_data', () => {
  const rows = describeAttribution({ utm_data: { referrer: 'https://vk.com/', landing_page: 'https://kempclub.pro/' }, referrer: null, landing_page: null });
  assert.deepEqual(rows.map((r) => r.key), ['referrer', 'landing_page']);
});

it('application without attribution shows nothing', () => {
  assert.deepEqual(describeAttribution({ utm_data: null, referrer: null, landing_page: null }), []);
  assert.deepEqual(describeAttribution({ utm_data: 'bad', referrer: '  ' }), []);
  assert.deepEqual(describeAttribution({ utm_data: { utm_source: 42 } }), []);
});

import assert from 'node:assert/strict';
import { it } from 'node:test';
import { normalizeApplicationPhone } from '../../supabase/functions/_shared/applicationPhone';

it('normalizes supported Russian application phone formats without dropping digits', () => {
  const valid = [
    ['8 (900) 000-00-00', '+79000000000'],
    ['7 900 000 00 00', '+79000000000'],
    [' +7\u00a0(900)\u202f000-00-00 ', '+79000000000'],
    ['9000000000', '+79000000000'],
    ['7000000000', '+77000000000'],
    ['8000000000', '+78000000000'],
  ];
  for (const [input, expected] of valid) assert.equal(normalizeApplicationPhone(input), expected, input);
});

it('rejects invalid lengths, explicit country codes, characters and JSON types', () => {
  for (const input of [
    '', '900000000', '+790000000001', '+8 900 000 00 00', '+9000000000', '19000000000',
    '7abc9000000000', '7900/0000000', '7.900.000.00.00', '++79000000000',
    '79000000+000', '79000000000\u2028', null, undefined, 79000000000, {}, [], true,
  ]) assert.equal(normalizeApplicationPhone(input), null, JSON.stringify(input));
});

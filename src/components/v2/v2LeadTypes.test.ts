import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { emptyV2LeadFields, formatV2Phone, validateV2Lead } from './v2LeadTypes';

const valid = () => ({ ...emptyV2LeadFields(), name: 'Тестовый Участник', phone: '+7 (000) 000-00-00' });
describe('Демонстрационные формы /v2', () => {
  it('имя ограничено 2–100 символами', () => {
    for (const length of [0, 1, 101]) assert.ok(validateV2Lead('trial_training', { ...valid(), name: 'А'.repeat(length) }).name);
    for (const length of [2, 100]) assert.equal(validateV2Lead('trial_training', { ...valid(), name: 'А'.repeat(length) }).name, undefined);
  });
  it('телефон содержит ровно 10 цифр после +7 в обеих формах', () => {
    assert.equal(formatV2Phone('80000000000'), '+7 (000) 000-00-00');
    for (const intent of ['trial_training', 'club_intro'] as const) {
      assert.equal(validateV2Lead(intent, valid()).phone, undefined);
      for (const phone of ['', '+7 (000) 000-00-0', '+7 (000) 000-00-000', '+8 (000) 000-00-00']) assert.ok(validateV2Lead(intent, { ...valid(), phone }).phone);
    }
  });
  it('Telegram необязателен, но непустой username проверяется', () => {
    for (const telegram of ['', '@test_demo', 'test_demo']) assert.equal(validateV2Lead('club_intro', { ...valid(), telegram }).telegram, undefined);
    for (const telegram of ['https://t.me/demo', '@x', '@' + 'x'.repeat(33)]) assert.ok(validateV2Lead('club_intro', { ...valid(), telegram }).telegram);
  });
  it('вопрос необязателен и ограничен 500 символами', () => {
    assert.equal(validateV2Lead('club_intro', { ...valid(), question: 'А'.repeat(500) }).question, undefined);
    assert.ok(validateV2Lead('club_intro', { ...valid(), question: 'А'.repeat(501) }).question);
  });
  it('honeypot блокирует обе формы', () => {
    for (const intent of ['trial_training', 'club_intro'] as const) assert.ok(validateV2Lead(intent, { ...valid(), website: 'bot' }).website);
  });
});
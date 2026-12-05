import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { awardToastSuffix } from './residentRewards';

describe('awardToastSuffix', () => {
  it('пусто без наград', () => {
    assert.equal(awardToastSuffix(undefined), '');
    assert.equal(awardToastSuffix([]), '');
    assert.equal(awardToastSuffix([{ points_delta: 0, coins_delta: 0 }]), '');
  });

  it('начисление баллов и коинов', () => {
    assert.equal(awardToastSuffix([{ points_delta: 10, coins_delta: 0 }]), ' · Начислено: +10 баллов, 0 коинов');
    assert.equal(awardToastSuffix([
      { points_delta: 10, coins_delta: 0 },
      { points_delta: 10, coins_delta: 70 },
    ]), ' · Начислено: +20 баллов, +70 коинов');
  });

  it('обращение наград', () => {
    assert.equal(awardToastSuffix([{ points_delta: -20, coins_delta: -70 }]), ' · Скорректировано: -20 баллов, -70 коинов');
  });
});

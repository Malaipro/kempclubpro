import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { V2_PYRAMID_LEVELS, v2PyramidGeometry } from './v2PyramidLevels';

describe('Пирамида КЭМП', () => {
  it('шесть уровней идут строго снизу вверх: от Окружения к Миссии', () => {
    assert.deepEqual(V2_PYRAMID_LEVELS.map((level) => level.title), [
      'Окружение',
      'Поведение',
      'Способности',
      'Убеждения и ценности',
      'Идентичность',
      'Миссия',
    ]);
  });

  it('у каждого уровня свой ярус: следующий уже предыдущего и стоит выше него', () => {
    const { tiers } = v2PyramidGeometry();
    assert.equal(tiers.length, V2_PYRAMID_LEVELS.length);
    for (let i = 1; i < tiers.length; i++) {
      assert.ok(tiers[i].frontWidth < tiers[i - 1].frontWidth);
      assert.ok(tiers[i].baseY < tiers[i - 1].baseY);
    }
  });

  it('вершина «Миссия» стоит на центральной оси и продолжает наклон остальных ярусов', () => {
    const { tiers } = v2PyramidGeometry();
    const apex = tiers[tiers.length - 1];
    const below = tiers[tiers.length - 2];
    const [left, right] = apex.silhouette;
    // остриё над серединой силуэта яруса (допуск на перспективу — 4% ширины)
    assert.ok(Math.abs(apex.tipX - (left + right) / 2) < (right - left) * 0.04);
    // левое и правое ребро наклонены так же, как у яруса ниже
    assert.ok(Math.abs(apex.leftLean - below.leftLean) < 0.05);
    assert.ok(Math.abs(apex.rightLean - below.rightLean) < 0.05);
    // левый и правый наклон силуэта зеркальны
    assert.ok(Math.abs(apex.leftLean - apex.rightLean) < 0.05);
  });
});

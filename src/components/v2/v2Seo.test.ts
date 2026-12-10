import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { V2_HOME_JSON_LD, V2_SEO_DESCRIPTION, V2_SEO_MODE, V2_SEO_TITLE, getV2Head, getV2MetaOverrides } from './v2Seo.ts';

describe('SEO /v2', () => {
  it('активен режим Draft', () => {
    assert.equal(V2_SEO_MODE, 'draft');
  });
  it('утверждённые Title и Description', () => {
    assert.equal(V2_SEO_TITLE, 'КЭМП — мужской клуб в Казани | Окружение, дисциплина, развитие');
    assert.equal(V2_SEO_DESCRIPTION, 'КЭМП — мужской клуб в Казани. Сильное окружение, дисциплина, физическое и ментальное развитие. Начни с 60-дневного интенсива или бесплатной тренировки.');
  });
  it('Draft: noindex, без своего canonical и без JSON-LD', () => {
    const head = getV2Head('draft');
    assert.equal(head.robots, 'noindex, nofollow');
    assert.equal(head.canonical, null);
    assert.equal(head.jsonLd, null);
    assert.equal(head.managedByPage, true);
    const overrides = getV2MetaOverrides(head);
    assert.deepEqual(overrides.find(([, key]) => key === 'robots'), ['name', 'robots', 'noindex, nofollow']);
    assert.ok(!overrides.some(([, key]) => key === 'og:url' || key === 'canonical'));
  });
  it('будущая главная: индексируется, canonical на корень, <head> задаёт index.html', () => {
    const head = getV2Head('home');
    assert.equal(head.robots, 'index, follow');
    assert.equal(head.canonical, 'https://kempclub.pro/');
    assert.equal(head.managedByPage, false);
    assert.equal(head.jsonLd, V2_HOME_JSON_LD);
  });
  it('JSON-LD: SportsClub и WebSite только с подтверждёнными сведениями', () => {
    const [club, site] = V2_HOME_JSON_LD['@graph'];
    assert.equal(club['@type'], 'SportsClub');
    assert.equal(site['@type'], 'WebSite');
    assert.equal(club.name, 'КЭМП');
    assert.equal(club.telephone, '+79673785151');
    assert.deepEqual(club.address, { '@type': 'PostalAddress', streetAddress: 'ул. Павлюхина, 108б к2', addressLocality: 'Казань', addressRegion: 'Республика Татарстан', addressCountry: 'RU' });
    assert.equal(club.founder.name, 'Дмитрий Андреев');
    assert.deepEqual(club.founder.sameAs, ['https://t.me/Dmitriy116']);
    assert.equal(club.description, V2_SEO_DESCRIPTION);
    const json = JSON.stringify(V2_HOME_JSON_LD);
    for (const banned of ['aggregateRating', 'review', 'award', 'priceRange', 'offers', 'taxID', 'vatID', 'legalName', '/v2']) assert.ok(!json.includes(banned), banned);
    assert.equal(json.split('Татарстан').length - 1, 1);
  });
});
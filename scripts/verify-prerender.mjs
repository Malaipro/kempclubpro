import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const HOME_TITLE = 'КЭМП — закрытый мужской клуб в Казани | 60-дневный интенсив';
const HOME_CLUB_H1 = 'Мужской клуб КЭМП в Казани';
const HOME_SLOGAN = 'МЕНЯЕШЬ СЕБЯ. МЕНЯЕТСЯ УРОВЕНЬ ТВОЕЙ ЖИЗНИ';
const PROGRAM_DIRECTIONS = [
  ['Бразильское джиу-джитсу', 'Учимся сохранять спокойствие под давлением'],
  ['Кикбоксинг', 'Ударная техника, работа в парах, защита и контроль дистанции'],
  ['ОФП, выносливость и закаливание', 'Функциональные тренировки, развитие силы, выносливости'],
  ['Пирамида КЭМП — ментальное развитие', 'Работаем с поведением, способностями, убеждениями'],
  ['Нутрициология и привычки', 'Разбираем основы питания, восстановления и режима'],
  ['Тактическая медицина и личная безопасность', 'Практические занятия по первой помощи'],
  ['Стрелковая подготовка', 'Практические занятия с несколькими видами настоящего огнестрельного оружия'],
  ['Командные испытания и выезды', 'Выходим из привычной обстановки: командные задачи'],
  ['Финальное испытание — «Гонка героев»', 'Завершающий вызов, где участники могут проверить'],
];

const count = (value, expression) => (value.match(expression) || []).length;
const text = (value) => value.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function verifyPrerender({ distDir = resolve('dist'), expectedHero = 'semantic' } = {}) {
  const html = readFileSync(resolve(distDir, 'index.html'), 'utf8');
  const robots = readFileSync(resolve(distDir, 'robots.txt'), 'utf8');
  const sitemap = readFileSync(resolve(distDir, 'sitemap.xml'), 'utf8');
  const llms = readFileSync(resolve(distDir, 'llms.txt'), 'utf8');

  assert.equal(count(html, /\0/g), 0, 'Prerender must not contain NUL bytes');
  assert.equal(count(html, /<h1(?:\s|>)/g), 1, 'Home must contain exactly one H1');
  assert.equal(count(html, /<title>/g), 1);
  assert.ok(html.includes(`<title>${HOME_TITLE}</title>`));
  assert.equal(count(html, /<meta name="description"/g), 1);
  assert.equal(count(html, /rel="canonical"/g), 1);
  assert.equal(count(html, /<link rel="canonical" href="https:\/\/kempclub\.pro\/" \/>/g), 1);
  assert.equal(count(html, /<meta name="robots"/g), 1);
  assert.ok(html.includes('<meta name="robots" content="index, follow" />'));
  assert.ok(html.includes('<div id="root" data-prerendered="home">'));

  const h1 = text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] || '');
  const subtitle = text(html.match(/<p class="kemp-home-hero__subtitle">([\s\S]*?)<\/p>/)?.[1] || '');
  if (expectedHero === 'semantic') {
    assert.equal(h1, HOME_CLUB_H1);
    assert.equal(subtitle, HOME_SLOGAN);
  } else {
    assert.equal(h1, HOME_SLOGAN);
    assert.equal(subtitle, HOME_CLUB_H1);
  }

  for (const [title, description] of PROGRAM_DIRECTIONS) {
    assert.ok(html.includes(escapeHtml(title)), `Missing program direction: ${title}`);
    assert.ok(html.includes(escapeHtml(description)), `Missing program description: ${title}`);
  }
  assert.equal(count(html, /<article id="program-direction-\d+"/g), 9);
  assert.equal(count(html, /<article id="program-direction-\d+"[^>]* hidden=""/g), 8);

  const heroSrc = html.match(/<figure class="kemp-home-hero__photo"><img src="([^"]+)"/)?.[1];
  const preloadHref = html.match(/<link rel="preload" as="image" href="([^"]+)" fetchpriority="high"/)?.[1];
  assert.ok(heroSrc?.includes('/assets/kamp-12-'), 'Hashed local hero photo is required');
  assert.equal(preloadHref, heroSrc, 'Preload must match the actual hero photo');
  assert.ok(existsSync(resolve(distDir, heroSrc.slice(1))), 'Hero asset must exist');

  const jsonLdBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(jsonLdBlocks.length, 1);
  const graph = JSON.parse(jsonLdBlocks[0][1])['@graph'];
  assert.equal(graph.length, 3);
  assert.deepEqual(graph.map((item) => item['@type']), [['Organization', 'SportsClub'], 'WebSite', 'Service']);
  assert.equal(new Set(graph.map((item) => item['@id'])).size, 3);
  assert.equal(graph[1].publisher['@id'], graph[0]['@id']);
  assert.equal(graph[2].provider['@id'], graph[0]['@id']);

  for (const forbidden of [
    '#results', 'id="results"', '/club-residents', 'start_date', 'is_active',
    'access_token', 'refresh_token', 'schedule_participants', 'resident_reward',
    'promo_duplicate', 'promo_campaign', 'utm_data',
  ]) {
    assert.ok(!html.includes(forbidden), `Forbidden prerender payload: ${forbidden}`);
  }

  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(locs, ['https://kempclub.pro/']);
  assert.equal(count(sitemap, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g), 1);
  assert.ok(robots.includes('Sitemap: https://kempclub.pro/sitemap.xml'));
  assert.ok(!/^Disallow: \/$/m.test(robots));

  const llmsLinks = [...llms.matchAll(/\[[^\]]+\]\((https:\/\/kempclub\.pro\/[^)]*)\)/g)].map((match) => match[1]);
  assert.deepEqual(llmsLinks, [
    'https://kempclub.pro/', 'https://kempclub.pro/#about', 'https://kempclub.pro/#program',
    'https://kempclub.pro/#club', 'https://kempclub.pro/#trial', 'https://kempclub.pro/#contact-form',
  ]);
  for (const link of llmsLinks.slice(1)) assert.ok(html.includes(`id="${link.split('#')[1]}"`), `Missing llms.txt anchor: ${link}`);
  assert.ok(!llms.includes('/join') && !llms.includes('/club-residents') && !llms.includes('#results'));

  console.log(`Verified prerender: ${resolve(distDir, 'index.html')} (${html.length} chars, hero ${expectedHero})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  verifyPrerender({
    distDir: resolve(process.env.KEMP_DIST_DIR || 'dist'),
    expectedHero: process.env.VITE_HERO_VARIANT === 'semantic' ? 'semantic' : 'slogan',
  });
}

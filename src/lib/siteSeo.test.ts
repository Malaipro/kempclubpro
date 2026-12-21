import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { HOME_TITLE, HOME_DESCRIPTION } from './homeSeo';

const read = (p: string) => readFileSync(resolve(import.meta.dirname, '../..', p), 'utf8');
const html = read('index.html');
const robots = read('public/robots.txt');
const sitemap = read('public/sitemap.xml');
const llms = read('public/llms.txt');
const header = read('src/components/Header.tsx');
const footer = read('src/components/Footer.tsx');
const count = (s: string, re: RegExp) => (s.match(re) || []).length;

it('index.html has one title, description, canonical and indexable robots', () => {
  assert.equal(count(html, /<title>/g), 1);
  assert.ok(html.includes(`<title>${HOME_TITLE}</title>`));
  assert.equal(count(html, /<meta name="description"/g), 1);
  assert.ok(html.includes(`<meta name="description" content="${HOME_DESCRIPTION}" />`));
  assert.equal(count(html, /rel="canonical"/g), 1);
  assert.ok(html.includes('<link rel="canonical" href="https://kempclub.pro/" />'));
  assert.equal(count(html, /<meta name="robots"/g), 1);
  assert.ok(html.includes('<meta name="robots" content="index, follow" />'));
  assert.equal(count(html, /name="viewport"/g), 1);
});

it('index.html keeps Metrika counter and Webmaster verification', () => {
  assert.ok(html.includes('ym(105195673, "init"'));
  assert.ok(html.includes('webvisor:true'));
  assert.ok(html.includes('<meta name="yandex-verification" content="84c7b86a43e29ab1" />'));
});

it('structured data is one valid graph with the Kazan address', () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1);
  const graph = JSON.parse(blocks[0][1])['@graph'];
  assert.equal(graph.length, 3);
  assert.deepEqual(graph[0]['@type'], ['Organization', 'SportsClub']);
  assert.equal(graph[1]['@type'], 'WebSite');
  assert.equal(graph[2]['@type'], 'Service');
  assert.equal(graph[0]['@id'], 'https://kempclub.pro/#club');
  assert.equal(graph[0].address.addressLocality, 'Казань');
  assert.equal(graph[0].telephone, '+79673785151');
  assert.equal(graph[1].publisher['@id'], graph[0]['@id']);
  assert.equal(graph[2].provider['@id'], graph[0]['@id']);
  assert.equal(graph[2].areaServed.name, 'Казань');
  assert.equal(graph[2].offers, undefined);
});

it('robots.txt closes private sections, keeps Clean-param and never closes the site', () => {
  for (const path of ['/app', '/telegram', '/change-password', '/dashboard', '/auth', '/admin/']) {
    assert.equal(count(robots, new RegExp(`^Disallow: ${path}$`, 'gm')), 2, path);
  }
  assert.equal(count(robots, /^Disallow: \/$/gm), 0);
  assert.equal(count(robots, /^Disallow: \/(join|club-residents)/gm), 0);
  assert.ok(robots.includes('Clean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&gclid&yclid&fbclid'));
  assert.ok(robots.includes('Sitemap: https://kempclub.pro/sitemap.xml'));
});

it('sitemap lists only indexable pages and a valid lastmod', () => {
  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, ['https://kempclub.pro/']);
  assert.equal(count(sitemap, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g), 1);
  const lastmod = sitemap.match(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/)?.[1];
  assert.ok(lastmod && !Number.isNaN(Date.parse(`${lastmod}T00:00:00Z`)));
  assert.ok(lastmod <= new Date().toISOString().slice(0, 10));
});

it('llms.txt links only to the public home and existing sections', () => {
  const links = [...llms.matchAll(/\[[^\]]+\]\((https:\/\/kempclub\.pro\/[^)]*)\)/g)].map((m) => m[1]);
  assert.deepEqual(links, [
    'https://kempclub.pro/',
    'https://kempclub.pro/#about',
    'https://kempclub.pro/#program',
    'https://kempclub.pro/#club',
    'https://kempclub.pro/#trial',
    'https://kempclub.pro/#contact-form',
  ]);
  assert.ok(llms.includes('Публичные результаты и персональные данные участников на сайте не публикуются.'));
});

it('public navigation and machine-readable files do not revive removed or private pages', () => {
  for (const source of [html, header, footer, sitemap, llms]) {
    assert.ok(!source.includes('#results'));
    assert.ok(!source.includes('/club-residents'));
  }
  for (const source of [sitemap, llms]) {
    assert.ok(!source.includes('/join'));
    assert.ok(!source.includes('/app'));
    assert.ok(!source.includes('/dashboard'));
    assert.ok(!source.includes('/auth'));
    assert.ok(!source.includes('/telegram'));
  }
});

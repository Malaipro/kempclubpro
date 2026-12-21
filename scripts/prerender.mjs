import { execFileSync } from 'node:child_process';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const distDir = resolve(process.env.KEMP_DIST_DIR || 'dist');
const prerenderDir = resolve(process.env.KEMP_PRERENDER_DIR || '.prerender');
const indexPath = resolve(distDir, 'index.html');

try {
  const { render } = await import(pathToFileURL(resolve(prerenderDir, 'entry-server.js')).href);
  const appHtml = await render('/');
  const template = await readFile(indexPath, 'utf8');
  const emptyRoot = '<div id="root"></div>';
  if (!template.includes(emptyRoot)) throw new Error('Empty #root was not found in dist/index.html');

  const html = template.replace(
    emptyRoot,
    `<div id="root" data-prerendered="home">${appHtml}</div>`,
  );
  await writeFile(indexPath, html);

  // lastmod отражает дату изменения кандидата, а не время очередной одинаковой сборки.
  const sitemapPath = resolve(distDir, 'sitemap.xml');
  let lastmod = process.env.KEMP_LASTMOD;
  if (!lastmod) {
    try {
      lastmod = execFileSync('git', ['log', '-1', '--format=%cs'], { encoding: 'utf8' }).trim();
    } catch {
      // В среде без .git остаётся проверенная дата из public/sitemap.xml.
    }
  }
  if (lastmod) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) throw new Error(`Invalid KEMP_LASTMOD: ${lastmod}`);
    const sitemap = await readFile(sitemapPath, 'utf8');
    await writeFile(sitemapPath, sitemap.replace(/<lastmod>.*?<\/lastmod>/, `<lastmod>${lastmod}</lastmod>`));
  }

  const { verifyPrerender } = await import('./verify-prerender.mjs');
  verifyPrerender({
    distDir,
    expectedHero: process.env.VITE_HERO_VARIANT === 'semantic' ? 'semantic' : 'slogan',
  });

  console.log(`Prerendered public home: ${indexPath} (${appHtml.length} chars)`);
} finally {
  await rm(prerenderDir, { recursive: true, force: true });
}

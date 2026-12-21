import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { mockPage, unexpectedErrors } from './helpers';

const variants = [
  { name: 'baseline', url: process.env.KEMP_BASELINE_URL },
  { name: 'variant-a', url: process.env.KEMP_BASE_URL || 'http://127.0.0.1:4173' },
  { name: 'variant-b', url: process.env.KEMP_SEMANTIC_URL },
];

test('capture baseline and both hero candidates', async ({ page }, testInfo) => {
  test.skip(!process.env.KEMP_BASELINE_URL || !process.env.KEMP_SEMANTIC_URL, 'Screenshot preview URLs are not configured');
  const output = resolve(process.env.KEMP_ARTIFACT_DIR || '../.kemp-seo-foundation/artifacts/screenshots');
  await mkdir(output, { recursive: true });
  for (const variant of variants) {
    const state = await mockPage(page, variant.url!, true);
    await page.goto(variant.url!);
    await expect(page.locator('.kemp-home-hero__photo img')).toBeVisible();
    await page.locator('.kemp-home-hero__photo img').evaluate(image => (image as HTMLImageElement).decode());
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: resolve(output, `${variant.name}-${testInfo.project.name}.png`),
      animations: 'disabled',
      fullPage: false,
    });
    expect(unexpectedErrors(state)).toEqual([]);
    await page.unrouteAll();
  }
});

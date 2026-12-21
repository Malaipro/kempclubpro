import { test, expect } from '@playwright/test';
import { mockPage, unexpectedErrors } from './helpers';

const BASE = process.env.KEMP_BASE_URL || 'http://127.0.0.1:4173';

test('hydration under production-like latency', async ({ page, context }) => {
  const state = await mockPage(page, BASE);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: 500 * 1024 / 8,
    uploadThroughput: 500 * 1024 / 8,
  });
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Мужской клуб КЭМП в Казани');
  await page.locator('#program-tab-9').click();
  await expect(page.locator('#program-direction-9')).toBeVisible();
  console.log('Hydration errors:', unexpectedErrors(state));
  expect(unexpectedErrors(state)).toEqual([]);
});

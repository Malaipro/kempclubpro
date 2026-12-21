import { test, expect } from '@playwright/test';
import { expectGoal, mockPage, unexpectedErrors, type MockState, type SubmitScenario } from './helpers';

const BASE = process.env.KEMP_BASE_URL || 'http://127.0.0.1:4173';
const QUERY = '?utm_source=e2e&utm_medium=local&utm_campaign=seo_candidate&utm_content=hero_a&utm_term=club&yclid=local-yclid';
const DIRECTIONS = [
  'Бразильское джиу-джитсу', 'Кикбоксинг', 'ОФП, выносливость и закаливание',
  'Пирамида КЭМП — ментальное развитие', 'Нутрициология и привычки',
  'Тактическая медицина и личная безопасность', 'Стрелковая подготовка',
  'Командные испытания и выезды', 'Финальное испытание — «Гонка героев»',
];

async function openTrial(page: import('@playwright/test').Page) {
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#trial')).toBeVisible();
  if (!await page.locator('#trial form').count()) {
    await page.locator('#trial').getByRole('button', { name: 'Записаться бесплатно', exact: true }).click();
  }
  await expect(page.locator('#trial form')).toBeVisible();
}

async function fillTrial(page: import('@playwright/test').Page, phone = '+7 (999) 123-45-67') {
  await openTrial(page);
  await page.locator('#trial input[placeholder="Имя"]').fill('Локальный тест');
  await page.locator('#trial input[type="tel"]').fill(phone);
}

async function fillContact(page: import('@playwright/test').Page, phone = '+7 (999) 123-45-67') {
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#contact-form form')).toBeVisible();
  await page.locator('#contact-form input').first().fill('Локальный тест');
  await expect(page.locator('#contact-form input').first()).toHaveValue('Локальный тест');
  await page.locator('#contact-application-phone').fill(phone);
  await expect(page.locator('#contact-application-phone')).toHaveValue(phone);
}

async function expectAttribution(payload: Record<string, unknown>, source: string) {
  expect(payload.source).toBe(source);
  expect(payload.name).toBe('Локальный тест');
  expect(payload.phone).toBe('+79991234567');
  const utm = payload.utm_data as Record<string, string>;
  expect(utm.utm_source).toBe('e2e');
  expect(utm.utm_medium).toBe('local');
  expect(utm.utm_campaign).toBe('seo_candidate');
  expect(utm.utm_content).toBe('hero_a');
  expect(utm.utm_term).toBe('club');
  expect(utm.yclid).toBe('local-yclid');
  expect(utm.landing_page).toContain(QUERY);
}

async function expectScenario(state: MockState, page: import('@playwright/test').Page, scenario: SubmitScenario, kind: 'trial' | 'contact') {
  state.scenario = scenario;
  state.payloads.length = 0;
  await page.goto(`/${QUERY}`);
  if (kind === 'trial') await fillTrial(page); else await fillContact(page);
  const form = page.locator(kind === 'trial' ? '#trial form' : '#contact-form form');
  const responsePromise = page.waitForResponse(response => response.url().includes('/functions/v1/submit-application'));
  if (scenario === 'success') {
    state.delayMs = 150;
    await form.evaluate(node => { const formNode = node as HTMLFormElement; formNode.requestSubmit(); formNode.requestSubmit(); });
  } else {
    await form.locator('button[type="submit"]').click();
  }
  const response = await responsePromise;
  console.log(`E2E ${kind} ${scenario}: HTTP ${response.status()}, payload count ${state.payloads.length}`);

  if (scenario === 'success' || scenario === 'duplicate') {
    await expect(page.getByText(kind === 'trial' ? 'Заявка принята — свяжемся для подтверждения.' : 'Заявка принята', { exact: true }).first()).toBeVisible();
  } else if (scenario === 'invalid_phone') {
    await expect(page.locator(kind === 'trial' ? '#trial-application-phone-error' : '#contact-application-phone-error')).toBeVisible();
  } else if (scenario === 'rate_limited') {
    await expect(page.getByText(/Слишком много попыток/).first()).toBeVisible();
  } else {
    await expect(page.getByText(/Заявка не сохранилась/).first()).toBeVisible();
  }
  expect(state.payloads).toHaveLength(1);
  await expectAttribution(state.payloads[0], kind);
  await expectGoal(page, kind === 'trial' ? 'kemp_trial_success' : 'kemp_application_success', scenario === 'success' ? 1 : 0);
  state.delayMs = 0;
}

test('home prerender hydrates and public navigation works', async ({ page, request }) => {
  const state = await mockPage(page, BASE);
  const staticResponse = await request.get('/');
  expect(staticResponse.status()).toBe(200);
  const staticHtml = await staticResponse.text();
  expect(staticHtml.match(/<h1(?:\s|>)/g)).toHaveLength(1);
  expect(staticHtml).toContain('Мужской клуб КЭМП в Казани');
  expect(staticHtml).not.toContain('#results');
  for (const marker of ['start_date', 'access_token', 'refresh_token', 'schedule_participants', 'resident_reward', 'promo_campaign', 'utm_data', '\0']) {
    expect(staticHtml).not.toContain(marker);
  }

  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('МЕНЯЕШЬ СЕБЯ');
  await expect(page.locator('.kemp-home-hero__subtitle')).toHaveText('Мужской клуб КЭМП в Казани');
  await expect(page.locator('#root[data-prerendered="home"]')).toHaveCount(1);

  for (let index = 1; index <= DIRECTIONS.length; index += 1) {
    await page.locator(`#program-tab-${index}`).click();
    await expect(page.locator(`#program-direction-${index}`)).toBeVisible();
    await expect(page.locator(`#program-direction-${index} h4`)).toHaveText(DIRECTIONS[index - 1]);
    await expect(page.locator('article[id^="program-direction-"]:visible')).toHaveCount(1);
  }

  await page.locator('.kemp-home-hero__actions a').first().click();
  await expect(page).toHaveURL(/#trial$/);
  await expect(page.locator('#trial')).toBeVisible();
  await page.locator('.kemp-home-hero__actions a').nth(1).click();
  await expect(page).toHaveURL(/#club$/);
  await expect(page.locator('#club')).toBeVisible();

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.getByRole('banner')).toHaveClass(/translate-y-0/);
  if ((page.viewportSize()?.width || 0) < 768) {
    await page.getByRole('button', { name: 'Открыть меню' }).click();
  }
  await page.getByRole('button', { name: 'Программа', exact: true }).first().click();
  await expect(page.locator('#program')).toBeVisible();
  expect(unexpectedErrors(state)).toEqual([]);
});

test('trial form handles validation, all server outcomes, attribution and duplicate submit', async ({ page }) => {
  const state = await mockPage(page, BASE);
  await page.goto(`/${QUERY}`);
  await fillTrial(page, '123');
  await page.locator('#trial button[type="submit"]').click();
  await expect(page.locator('#trial-application-phone-error')).toBeVisible();
  expect(state.payloads).toHaveLength(0);

  for (const scenario of ['invalid_phone', 'rate_limited', 'server', 'idless', 'duplicate', 'success'] as SubmitScenario[]) {
    await expectScenario(state, page, scenario, 'trial');
  }
  expect(unexpectedErrors(state, false, true)).toEqual([]);
});

test('club form handles validation, all server outcomes, attribution and duplicate submit', async ({ page }) => {
  const state = await mockPage(page, BASE);
  await page.goto(`/${QUERY}`);
  await fillContact(page, '123');
  await page.locator('#contact-form button[type="submit"]').click();
  await expect(page.locator('#contact-application-phone-error')).toBeVisible();
  expect(state.payloads).toHaveLength(0);

  for (const scenario of ['invalid_phone', 'rate_limited', 'server', 'idless', 'duplicate', 'success'] as SubmitScenario[]) {
    await expectScenario(state, page, scenario, 'contact');
  }
  expect(unexpectedErrors(state, false, true)).toEqual([]);
});

test('SPA routes remain usable and unknown URL retains the static_host soft-404 gate', async ({ page }) => {
  const state = await mockPage(page, BASE);
  for (const path of ['/auth', '/app/login', '/app/reset-password', '/app', '/dashboard']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('#root')).not.toBeEmpty();
  }
  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByText('Вход в личный кабинет')).toBeVisible();

  await page.goto('/app/login');
  await expect(page.locator('h1')).toHaveText('КЭМП');
  await page.goto('/app/reset-password');
  await expect(page.getByText(/Ссылка недействительна или устарела/)).toBeVisible();
  await page.goto('/app');
  await expect(page).toHaveURL(/\/app\/login$/);
  await page.goto('/telegram');
  await expect(page.getByRole('heading', { name: 'Откройте в Telegram' })).toBeVisible();

  const missing = await page.goto('/definitely-not-a-page');
  expect(missing?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible();
  expect(unexpectedErrors(state, true)).toEqual([]);
});

test('semantic hero variant hydrates with one semantic H1', async ({ page }) => {
  const semanticURL = process.env.KEMP_SEMANTIC_URL;
  test.skip(!semanticURL, 'Semantic preview URL is not configured');
  const state = await mockPage(page, semanticURL!);
  await page.goto(semanticURL!);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Мужской клуб КЭМП в Казани');
  await expect(page.locator('.kemp-home-hero__subtitle')).toHaveText('МЕНЯЕШЬ СЕБЯ. МЕНЯЕТСЯ УРОВЕНЬ ТВОЕЙ ЖИЗНИ');
  expect(unexpectedErrors(state)).toEqual([]);
});

test('HTTP serves identical HTML to people and Yandex plus discovery files', async ({ request }) => {
  const normal = await request.get('/', { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36' } });
  const yandex = await request.get('/', { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)' } });
  expect(normal.status()).toBe(200);
  expect(yandex.status()).toBe(200);
  expect(Buffer.from(await normal.body()).equals(Buffer.from(await yandex.body()))).toBe(true);
  const html = await normal.text();
  expect(html.match(/rel="canonical" href="https:\/\/kempclub\.pro\/"/g)).toHaveLength(1);

  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(robots.headers()['content-type']).toContain('text/plain');
  expect(await robots.text()).toContain('Sitemap: https://kempclub.pro/sitemap.xml');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toMatch(/xml/);
  expect(await sitemap.text()).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  const llms = await request.get('/llms.txt');
  expect(llms.status()).toBe(200);
  expect(llms.headers()['content-type']).toContain('text/plain');
  expect(await llms.text()).toContain('https://kempclub.pro/#program');
});

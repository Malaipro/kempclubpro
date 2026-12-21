import { expect, type Page } from '@playwright/test';

export type SubmitScenario = 'success' | 'duplicate' | 'invalid_phone' | 'rate_limited' | 'server' | 'idless';

export interface MockState {
  scenario: SubmitScenario;
  delayMs: number;
  payloads: Record<string, unknown>[];
  consoleErrors: string[];
  pageErrors: string[];
  externalRequests: string[];
}

const SUPABASE_HOST = 'wfjvjvbjjxcgkaolkgdq.supabase.co';
const STATIC_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

export async function mockPage(page: Page, baseURL: string, allowStaticExternal = false): Promise<MockState> {
  const state: MockState = {
    scenario: 'success', delayMs: 0, payloads: [], consoleErrors: [], pageErrors: [], externalRequests: [],
  };
  const localOrigin = new URL(baseURL).origin;

  await page.addInitScript(() => {
    const target = window as unknown as { __e2eGoals?: unknown[][]; ym?: (...args: unknown[]) => void; WebSocket?: unknown };
    target.__e2eGoals = [];
    target.ym = (...args: unknown[]) => { target.__e2eGoals?.push(args); };
    target.WebSocket = class OfflineWebSocket {
      static readonly CONNECTING = 0;
      static readonly OPEN = 1;
      static readonly CLOSING = 2;
      static readonly CLOSED = 3;
      readonly CONNECTING = 0;
      readonly OPEN = 1;
      readonly CLOSING = 2;
      readonly CLOSED = 3;
      readyState = 0;
      onopen = null;
      onmessage = null;
      onerror = null;
      onclose = null;
      send() { /* offline mock */ }
      close() { this.readyState = 3; }
      addEventListener() { /* offline mock */ }
      removeEventListener() { /* offline mock */ }
    };
  });

  page.on('console', message => {
    if (message.type() === 'error') state.consoleErrors.push(message.text());
  });
  page.on('pageerror', error => {
    state.pageErrors.push(error.message);
    console.error(`E2E page error: ${error.stack || error.message}`);
  });

  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === localOrigin || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    state.externalRequests.push(url.href);

    if (allowStaticExternal && STATIC_HOSTS.has(url.hostname)) return route.continue();

    if (url.hostname === SUPABASE_HOST) {
      if (url.pathname === '/functions/v1/submit-application') {
        const payload = JSON.parse(request.postData() || '{}') as Record<string, unknown>;
        state.payloads.push(payload);
        if (state.delayMs) await new Promise(resolve => setTimeout(resolve, state.delayMs));
        const responses = {
          success: { status: 200, body: { id: 'local-e2e-saved-id' } },
          duplicate: { status: 200, body: { id: 'local-e2e-duplicate-id', promo_duplicate: true } },
          invalid_phone: { status: 400, body: { error: 'invalid_phone' } },
          rate_limited: { status: 429, body: { error: 'rate_limited' } },
          server: { status: 500, body: { error: 'server_error' } },
          idless: { status: 200, body: { ok: true } },
        };
        const response = responses[state.scenario];
        return route.fulfill({ status: response.status, contentType: 'application/json', body: JSON.stringify(response.body) });
      }
      if (url.pathname.startsWith('/rest/v1/rpc/') || url.pathname.startsWith('/rest/v1/rpc')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
      }
      if (url.pathname.startsWith('/rest/v1/')) {
        const isStreams = url.pathname === '/rest/v1/streams';
        return route.fulfill({ status: 200, contentType: 'application/json', body: isStreams ? 'null' : '[]' });
      }
      if (url.pathname.startsWith('/auth/v1/')) {
        return route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"offline_e2e"}' });
      }
      return route.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"blocked_by_e2e"}' });
    }

    if (url.hostname === 'telegram.org') {
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    }
    if (request.resourceType() === 'script') {
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    }
    return route.fulfill({ status: 204, body: '' });
  });
  return state;
}

export function unexpectedErrors(state: MockState, allowNotFound = false, allowExpectedHttpErrors = false): string[] {
  return [...state.consoleErrors, ...state.pageErrors].filter(message => {
    if (allowNotFound && message.includes('404 Error: User attempted to access non-existent route:')) return false;
    if (allowExpectedHttpErrors && /Failed to load resource: the server responded with a status of (400|429|500)/.test(message)) return false;
    return true;
  });
}

export async function goals(page: Page): Promise<unknown[][]> {
  return page.evaluate(() => (window as unknown as { __e2eGoals: unknown[][] }).__e2eGoals);
}

export async function expectGoal(page: Page, goal: string, count: number) {
  const calls = (await goals(page)).filter(args => args[1] === 'reachGoal' && args[2] === goal);
  expect(calls).toHaveLength(count);
}

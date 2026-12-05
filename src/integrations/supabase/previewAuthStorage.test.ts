import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { brokeredPreviewStorage, type PreviewAuthStorage } from './previewAuthStorage';

const key = 'fixture-session';
const oldSession = 'synthetic-old-session';
const newSession = 'synthetic-new-session';
const editorOrigin = 'https://lovable.dev';

interface BrokerRequest {
  type: string;
  requestId: string;
  value?: string;
}

interface Fixture {
  adapter: PreviewAuthStorage;
  disk: Map<string, string>;
  requests: BrokerRequest[];
  editorValue?: string | null;
  deferReply?: (reply: () => void) => void;
  denied: Set<'read' | 'write' | 'remove'>;
}

async function withPreview(check: (fixture: Fixture) => Promise<void>, standalone = false) {
  const disk = new Map<string, string>();
  const denied = new Set<'read' | 'write' | 'remove'>();
  const requests: BrokerRequest[] = [];
  let fixture: Fixture;
  const page = Object.assign(new EventTarget(), {
    parent: {
      postMessage(message: BrokerRequest, targetOrigin: string) {
        assert.equal(targetOrigin, editorOrigin);
        requests.push(message);
        const value = fixture.editorValue;
        if (value === undefined) return;
        const reply = () => {
          page.dispatchEvent(new MessageEvent('message', {
            origin: editorOrigin,
            data: { type: 'lovable-preview-auth:result', requestId: message.requestId, ok: true, value },
          }));
        };
        if (fixture.deferReply) fixture.deferReply(reply);
        else queueMicrotask(reply);
      },
    },
  });
  const realSetTimeout = globalThis.setTimeout;
  const globals = {
    window: standalone ? Object.assign(page, { parent: page }) : page,
    location: {
      hostname: 'project--00000000-0000-0000-0000-000000000001.lovableproject.com',
      ancestorOrigins: [editorOrigin],
    },
    document: { referrer: '' },
    localStorage: {
      getItem(name: string) {
        if (denied.has('read')) throw Error('Storage read denied');
        return disk.get(name) ?? null;
      },
      setItem(name: string, value: string) {
        if (denied.has('write')) throw Error('Storage write denied');
        disk.set(name, value);
      },
      removeItem(name: string) {
        if (denied.has('remove')) throw Error('Storage removal denied');
        disk.delete(name);
      },
    },
    setTimeout: (callback: () => void) => realSetTimeout(callback, 5),
  };
  const saved = new Map(Object.keys(globals).map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }

  try {
    const adapter = brokeredPreviewStorage();
    assert.ok(adapter);
    fixture = { adapter, disk, requests, denied, editorValue: null };
    await check(fixture);
  } finally {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}

describe('Preview Auth storage', () => {
  it('stores a login and restores a valid session from the editor', () => withPreview(async f => {
    f.editorValue = oldSession;
    assert.equal(await f.adapter.getItem(key), oldSession);
    assert.equal(f.disk.get(key), oldSession);

    f.editorValue = newSession;
    await f.adapter.setItem(key, newSession);
    assert.equal(await f.adapter.getItem(key), newSession);
    assert.equal(f.disk.get(key), newSession);
  }));

  it('removes a session on logout and tells the editor', () => withPreview(async f => {
    f.editorValue = oldSession;
    await f.adapter.setItem(key, oldSession);
    f.editorValue = '';
    await f.adapter.removeItem(key);
    assert.equal(f.disk.has(key), false);
    assert.ok(f.requests.some(r => r.type === 'lovable-preview-auth:remove' && r.value === oldSession));
    assert.equal(await f.adapter.getItem(key), null);
  }));

  it('clears local storage when the editor reports a revocation', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.editorValue = '';
    assert.equal(await f.adapter.getItem(key), null);
    assert.equal(f.disk.has(key), false);
  }));

  it('does not fall back to a revoked session if removal failed and the editor goes silent', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.denied.add('remove');
    f.editorValue = '';
    assert.equal(await f.adapter.getItem(key), null);
    assert.equal(f.disk.get(key), oldSession);

    f.editorValue = undefined;
    assert.equal(await f.adapter.getItem(key), null);
    assert.equal(f.requests.at(-1)?.value, undefined);
  }));

  it('does not restore a revoked disk session after a reload without the editor', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.denied.add('remove');
    f.editorValue = '';
    assert.equal(await f.adapter.getItem(key), null);
    assert.equal(f.disk.get(key), oldSession);

    f.editorValue = undefined;
    const reloaded = brokeredPreviewStorage();
    assert.ok(reloaded);
    const requestCount = f.requests.length;
    assert.equal(await reloaded.getItem(key), null);
    assert.deepEqual(f.requests.slice(requestCount).map(request => request.value), [undefined, undefined]);
    assert.equal(f.disk.get(key), oldSession);
  }));

  it('does not fall back to an old session after a logout with blocked deletion', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.denied.add('remove');
    f.editorValue = '';
    await f.adapter.removeItem(key);

    f.editorValue = undefined;
    assert.equal(f.disk.get(key), oldSession);
    assert.equal(await f.adapter.getItem(key), null);
  }));

  it('keeps using the editor when all storage methods throw', () => withPreview(async f => {
    for (const operation of ['read', 'write', 'remove'] as const) f.denied.add(operation);
    f.editorValue = newSession;
    await f.adapter.setItem(key, newSession);
    assert.equal(await f.adapter.getItem(key), newSession);
    f.editorValue = '';
    await f.adapter.removeItem(key);
    assert.equal(await f.adapter.getItem(key), null);
  }));

  it('does not trust a disk-only session when the editor is silent or has no session', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.editorValue = undefined;
    assert.equal(await f.adapter.getItem(key), null);
    assert.deepEqual(f.requests.map(request => request.value), [undefined, undefined]);

    f.editorValue = null;
    assert.equal(await f.adapter.getItem(key), null);
    assert.equal(f.requests.at(-1)?.value, undefined);
  }));

  it('restores a confirmed editor session after reload when storage is blocked', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    for (const operation of ['read', 'write', 'remove'] as const) f.denied.add(operation);
    f.editorValue = '';
    assert.equal(await f.adapter.getItem(key), null);

    const reloaded = brokeredPreviewStorage();
    assert.ok(reloaded);
    f.editorValue = undefined;
    assert.equal(await reloaded.getItem(key), null);

    f.editorValue = newSession;
    assert.equal(await reloaded.getItem(key), newSession);
    f.editorValue = undefined;
    assert.equal(await reloaded.getItem(key), newSession);
    assert.equal(f.disk.get(key), oldSession);
  }));

  it('keeps standalone Preview login only for the current page', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    assert.equal(await f.adapter.getItem(key), null);
    await f.adapter.setItem(key, newSession);
    assert.equal(await f.adapter.getItem(key), newSession);

    const reloaded = brokeredPreviewStorage();
    assert.ok(reloaded);
    assert.equal(await reloaded.getItem(key), null);
    await f.adapter.removeItem(key);
    assert.equal(await f.adapter.getItem(key), null);
    assert.equal(f.requests.length, 0);
  }, true));

  it('persists a new login after revocation even when the previous delete failed', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.denied.add('remove');
    f.editorValue = '';
    assert.equal(await f.adapter.getItem(key), null);

    f.editorValue = newSession;
    await f.adapter.setItem(key, newSession);
    assert.equal(f.disk.get(key), newSession);
    f.editorValue = undefined;
    assert.equal(await f.adapter.getItem(key), newSession);
  }));

  it('honors a revocation returned by the editor when writing to disk fails', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.denied.add('write');
    f.denied.add('remove');
    f.editorValue = '';
    await f.adapter.setItem(key, newSession);

    f.editorValue = undefined;
    assert.equal(f.disk.get(key), oldSession);
    assert.equal(await f.adapter.getItem(key), null);
  }));

  it('ignores a stale editor reply that arrives after logout', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.denied.add('remove');
    f.editorValue = oldSession;
    let staleReply: (() => void) | undefined;
    f.deferReply = reply => { staleReply = reply; };
    const pendingRead = f.adapter.getItem(key);
    f.deferReply = undefined;

    f.editorValue = '';
    await f.adapter.removeItem(key);
    assert.ok(staleReply);
    staleReply();
    assert.equal(await pendingRead, null);
  }));

  it('can retain a fresh login in memory when the stale disk value cannot be replaced', () => withPreview(async f => {
    f.disk.set(key, oldSession);
    f.denied.add('remove');
    f.editorValue = '';
    assert.equal(await f.adapter.getItem(key), null);

    f.denied.add('write');
    f.editorValue = newSession;
    await f.adapter.setItem(key, newSession);
    f.editorValue = undefined;
    assert.equal(f.disk.get(key), oldSession);
    assert.equal(await f.adapter.getItem(key), newSession);
  }));
});

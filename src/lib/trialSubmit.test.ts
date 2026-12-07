import { it } from 'node:test';
import assert from 'node:assert/strict';
import { createTrialSubmitter, reportTrialGoal, TRIAL_GOAL, METRIKA_ID, type TrialPayload } from './trialSubmit';

const payload: TrialPayload = { source: 'trial', name: 'Тест Тестов', phone: '+70000000000', hp_field: '' };
const reply = (status: number, body: unknown) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const goals = () => {
  const calls: unknown[][] = [];
  return { calls, ym: (...a: unknown[]) => { calls.push(a); } };
};

it('saved application with id is a success and sends the goal once', async () => {
  const outcome = await createTrialSubmitter(reply(200, { id: 'a1' }))(payload);
  const g = goals();
  assert.equal(outcome, 'success');
  assert.equal(reportTrialGoal(outcome, g.ym), true);
  assert.deepEqual(g.calls, [[METRIKA_ID, 'reachGoal', TRIAL_GOAL]]);
});

it('skipped reply is not a success and sends no goal', async () => {
  const outcome = await createTrialSubmitter(reply(200, { skipped: true }))(payload);
  const g = goals();
  assert.equal(outcome, 'failed');
  assert.equal(reportTrialGoal(outcome, g.ym), false);
  assert.equal(g.calls.length, 0);
});

it('ok reply without id or with empty id is not a success', async () => {
  assert.equal(await createTrialSubmitter(reply(200, {}))(payload), 'failed');
  assert.equal(await createTrialSubmitter(reply(200, { id: '' }))(payload), 'failed');
  assert.equal(await createTrialSubmitter(reply(500, { id: 'a1' }))(payload), 'failed');
});

it('network error and rate limit send no goal', async () => {
  const net = await createTrialSubmitter(async () => { throw new Error('offline'); })(payload);
  const limited = await createTrialSubmitter(reply(429, {}))(payload);
  const g = goals();
  assert.equal(net, 'network');
  assert.equal(limited, 'rate_limited');
  reportTrialGoal(net, g.ym);
  reportTrialGoal(limited, g.ym);
  assert.equal(g.calls.length, 0);
});

it('second press while sending makes no second request', async () => {
  let requests = 0;
  let release: (v: unknown) => void = () => {};
  const submit = createTrialSubmitter(async () => {
    requests += 1;
    await new Promise((r) => { release = r; });
    return { ok: true, status: 200, json: async () => ({ id: 'a1' }) };
  });
  const first = submit(payload);
  const second = await submit(payload);
  release(null);
  assert.equal(second, 'busy');
  assert.equal(await first, 'success');
  assert.equal(requests, 1);
});

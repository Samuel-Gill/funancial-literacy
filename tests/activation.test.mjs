import assert from 'node:assert/strict';
import test from 'node:test';
import { requestCode } from '../src/lib/admin/mail.mjs';
import { loginAddress, stagingProof } from '../src/lib/auth/staging.mjs';

const email = 'learner@test.funancial.invalid';
const allowed = async () => ({ data: email, error: null });
const accepted = async () => ({ data: {}, error: null });
const interrupted = async () => {
  throw Error('connection lost');
};

test('interrupted initial claim, replay and explicit resend are separate outcomes', async () => {
  let claimed = false;
  let calls = 0;
  const claim = async () => {
    if (claimed) return { data: null, error: null };
    claimed = true;
    return allowed();
  };
  const send = async (to) => {
    calls++;
    assert.equal(to, email);
    return calls === 1 ? interrupted() : accepted();
  };
  assert.equal(await requestCode(true, claim, send), 'unknown');
  assert.equal(await requestCode(true, claim, send), 'replay');
  assert.equal(calls, 1);
  assert.equal(await requestCode(false, allowed, send), 'accepted');
  assert.equal(await requestCode(true, claim, send), 'replay');
  assert.equal(calls, 2);
});

test('no email call on a missing, failed, restricted or throttled authorization', async () => {
  let sent = 0;
  const send = async () => {
    sent++;
    return accepted();
  };
  for (const [code, expected] of [
    ['FL005', 'limited'],
    ['FL007', 'restricted'],
    ['42501', 'denied'],
    ['other', 'unknown'],
  ]) {
    assert.equal(await requestCode(true, async () => ({ data: email, error: { code } }), send), expected);
  }
  assert.equal(await requestCode(true, interrupted, send), 'unknown');
  assert.equal(await requestCode(false, async () => ({ data: null, error: null }), send), 'unknown');
  assert.equal(await requestCode(true, async () => ({ data: '', error: null }), send), 'unknown');
  assert.equal(sent, 0);
});

test('only a current positive API response is accepted, never a failure or an empty result', async () => {
  for (const [status, expected] of [
    [422, 'rejected'],
    [429, 'limited'],
    [408, 'unknown'],
    [503, 'unknown'],
    [0, 'unknown'],
  ]) {
    const send = async () => ({ data: null, error: { status } });
    assert.equal(await requestCode(true, allowed, send), expected);
  }
  assert.equal(await requestCode(true, allowed, async () => ({ data: null, error: null })), 'unknown');
  assert.equal(await requestCode(true, allowed, accepted), 'accepted');
});

test('Vercel Preview and custom staging allow aliases independently of the MFA window. Production blocks both.', () => {
  const now = Date.now();
  const ref = 'a'.repeat(20);
  const env = {
    VERCEL: '1',
    VERCEL_ENV: 'preview',
    VERCEL_TARGET_ENV: 'preview',
    FL_ENVIRONMENT: 'synthetic-staging',
    FL_STAGING_PROJECT: ref,
    FL_STUDENT_DOMAIN: 'test.funancial.invalid',
    NEXT_PUBLIC_SUPABASE_URL: 'https://' + ref + '.supabase.co',
  };
  assert.equal(loginAddress('Learner', env), email);
  assert.equal(stagingProof(env, 'actor', now), undefined);
  const window = { ...env, FL_MFA_KEY: 'd'.repeat(64), FL_MFA_UNTIL: new Date(now + 3600000).toISOString() };
  for (const target of ['preview', 'staging']) {
    const active = { ...window, VERCEL_TARGET_ENV: target };
    assert.equal(loginAddress('Learner', active), email);
    assert.ok(stagingProof(active, 'actor', now));
  }
  for (const change of [
    { VERCEL_ENV: 'production' },
    { VERCEL_TARGET_ENV: 'production' },
    { FL_STAGING_PROJECT: 'b'.repeat(20) },
    { FL_ENVIRONMENT: '' },
  ]) {
    const blocked = { ...window, ...change };
    assert.equal(loginAddress('Learner', blocked), '');
    assert.equal(stagingProof(blocked, 'actor', now), undefined);
  }
});

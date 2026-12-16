// Verify the current operator-selected mode without changing policy or exposing credentials.
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { stagingProof } from '../src/lib/auth/staging.mjs';
const env = process.env;
assert.equal(env.NEXT_PUBLIC_SUPABASE_URL, 'http://127.0.0.1:54321');
assert.equal(env.FL_STAGING_PROJECT, 'local');
const mode = process.argv[2];
assert.ok(['required', 'relaxed', 'expired'].includes(mode));
const url = env.NEXT_PUBLIC_SUPABASE_URL,
  key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };
const { data, error } = await createClient(url, key, { auth }).auth.signInWithPassword({
  email: 'district_admin@funancial.invalid',
  password: 'LocalOnly-Funancial-2026!',
});
assert.ifError(error);
const member = { p_membership: '00000000-0000-4000-8000-000000000031' };
const proof = stagingProof(
  env,
  data.user.id,
  mode === 'expired' ? Date.parse(env.FL_MFA_UNTIL) - 5000 : Date.now(),
);
if (mode !== 'required') assert.ok(proof);
for (const token of ['', '0'.repeat(64), proof]) {
  const c = createClient(url, key, {
    auth,
    global: {
      headers: { Authorization: 'Bearer ' + data.session.access_token, 'x-fl-staging-proof': token || '' },
    },
  });
  const result = await c.rpc('admin_overview', member);
  const allow = mode === 'relaxed' && token === proof;
  if (allow) assert.ifError(result.error);
  else assert.equal(result.error?.code, '42501');
  const { data: workspaces, error: problem } = await c.rpc('my_workspaces');
  assert.ifError(problem);
  assert.equal(!!workspaces[0].relaxed_until, allow);
  assert.ok((await c.from('admin_mfa_windows').select('issuer')).error);
  assert.ok((await c.schema('private').from('admin_mfa_windows').select('issuer')).error);
}
console.log('Administrator policy verified:', mode);

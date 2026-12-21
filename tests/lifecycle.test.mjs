import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { stagingProof, stagingProject, loginAddress } from '../src/lib/auth/staging.mjs';
import { dashboard, destination, workspaceName } from '../src/lib/auth/workspaces.mjs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const now = Date.parse('2026-12-14T00:00:00Z');
const env = {
  FL_ENVIRONMENT: 'synthetic-staging',
  FL_STAGING_PROJECT: 'local',
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  FL_STUDENT_DOMAIN: 'test.funancial.invalid',
  FL_MFA_KEY: 'b'.repeat(64),
  FL_MFA_UNTIL: '2026-12-14T00:01:00Z',
};

test('workspace preference never authorizes an absent membership or an external URL', () => {
  const teacher = { id: 'a', role: 'teacher' },
    student = { id: 'b', role: 'student' },
    admin = { id: 'c', role: 'district_admin' };
  assert.equal(destination([], admin.id), '/workspace');
  assert.equal(destination([teacher], 'b'), '/adult?membership=a');
  assert.equal(destination([teacher, student], 'https://example.invalid'), '/workspace');
  assert.equal(destination([teacher, student], 'b'), '/student?membership=b');
  assert.equal(destination([teacher, student, admin], 'c'), '/admin?membership=c');
  assert.equal(dashboard({ id: '?x=/a', role: 'platform_admin' }), '/admin?membership=%3Fx%3D%2Fa');
  assert.equal(
    workspaceName({ organization: 'West', parent: 'Demo', tenants: { name: 'Demo' } }),
    'West · Demo',
  );
});
test('staging requires the exact project, private key, environment and unexpired window', () => {
  const proof = stagingProof(env, 'a', now);
  assert.match(proof, /^[a-f0-9]{64}$/);
  assert.notEqual(proof, stagingProof(env, 'b', now));
  for (const change of [
    { FL_MFA_KEY: '' },
    { FL_MFA_KEY: 'abc' },
    { FL_STAGING_PROJECT: undefined },
    { FL_ENVIRONMENT: 'production' },
    { VERCEL_ENV: 'production' },
    { VERCEL_TARGET_ENV: 'production' },
    { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid' },
    { FL_MFA_UNTIL: '2026-12-22' },
    { FL_MFA_UNTIL: 'invalid' },
    { FL_MFA_UNTIL: undefined },
  ])
    assert.equal(stagingProof({ ...env, ...change }, 'a', now), undefined);
  assert.equal(stagingProof(env, 'a', now + 60000), undefined);
  const ref = 'a'.repeat(20);
  assert.ok(
    stagingProject({
      ...env,
      FL_STAGING_PROJECT: ref,
      NEXT_PUBLIC_SUPABASE_URL: 'https://' + ref + '.supabase.co',
    }),
  );
  assert.equal(stagingProof(env, undefined, now), undefined);
});
test('student aliases are only enabled on synthetic projects', () => {
  assert.equal(loginAddress('Test_123', env), 'test_123@test.funancial.invalid');
  assert.equal(loginAddress('Test_123', {}), '');
  assert.equal(loginAddress('a/b', env), '');
  assert.equal(loginAddress('regular@school.invalid', {}), 'regular@school.invalid');
});
test('server-only provisioning is isolated from the browser and ordinary database operations', () => {
  const service = read('src/lib/admin/provision.ts');
  assert.match(service, /import ['"]server-only['"]/);
  assert.match(service, /\.auth\.admin/);
  assert.doesNotMatch(service, /deleteUser|listUsers|updateUserById|\.from\(/);
  for (const f of readdirSync(new URL('../src', import.meta.url), { recursive: true })) {
    if (!/\.(ts|tsx|mjs)$/.test(f)) continue;
    const s = read('src/' + f);
    assert.doesNotMatch(s, /NEXT_PUBLIC_(?:SUPABASE_)?(?:SECRET|SERVICE_ROLE|FL_MFA)/);
    if (f !== 'lib/admin/provision.ts') assert.doesNotMatch(s, /SUPABASE_SECRET_KEY/);
  }
});
test('security definer functions have fixed paths and explicit revocations', () => {
  const sql = read('supabase/migrations/202612140001_v042_administrative_hardening.sql');
  for (const [, name, definition] of sql.matchAll(
    /create (?:or replace )?function ((?:private|public)\.\w+)\(([\s\S]*?)as \$\$/g,
  )) {
    assert.match(definition, /security definer set search_path=''/, name);
    assert.ok(sql.slice(sql.indexOf('revoke all on function')).includes(name + '('), name);
  }
  assert.doesNotMatch(sql, /drop table|delete from|disable row level security/i);
  assert.match(sql, /raw_app_meta_data->>'fl_request'=req.id::text/);
  assert.match(sql, /t.revision is distinct from p_revision/);
});
test('release metadata and locked dependency versions agree', () => {
  const lock = JSON.parse(read('package-lock.json'));
  for (const version of [lock.version, lock.packages[''].version, JSON.parse(read('package.json')).version])
    assert.equal(version, '0.4.3');
  assert.ok(read('src/app/api/v1/health/route.ts').includes('0.4.3'));
});

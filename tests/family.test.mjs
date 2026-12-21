import test from 'node:test';
import assert from 'node:assert/strict';
import { destination, dashboard } from '../src/lib/auth/workspaces.mjs';
import { parentMemberships, schoolPage, readSchool } from '../src/lib/family/read.mjs';
const parent = (id, organization = 'School') => ({ id, organization, role: 'parent' });
test('parent-only identities enter one family dashboard; mixed roles retain their selection', () => {
  const a = parent('a'), b = parent('b'), teacher = { id: 't', role: 'teacher' };
  assert.equal(destination([a, b], undefined), '/family');
  assert.equal(destination([a, b], 'revoked'), '/family');
  assert.equal(destination([a, teacher], undefined), '/workspace');
  assert.equal(destination([a, teacher], 't'), '/adult?membership=t');
  assert.equal(destination([a, teacher], 'a'), '/family');
  assert.equal(destination([teacher], 'a'), '/adult?membership=t');
  assert.equal(destination([], 'a'), '/workspace');
  assert.equal(dashboard(a), '/family');
});
test('family pagination includes each authorized parent membership once, with bounded requests', () => {
  const source = [...Array.from({ length: 19 }, (_, i) => parent(String(i).padStart(2, '0'))), { id: 'teacher', role: 'teacher' }];
  const parents = parentMemberships(source);
  assert.equal(source.length, 20);
  assert.equal(parents.length, 19);
  const pages = [0, 8, 16].map(n => schoolPage(parents, String(n)));
  assert.deepEqual(pages.map(p => p.schools.length), [8, 8, 3]);
  assert.equal(new Set(pages.flatMap(p => p.schools.map(m => m.id))).size, 19);
  assert.equal(schoolPage(parents, '999999').offset, 16);
  assert.equal(schoolPage(parents, '-1').offset, 0);
  assert.equal(schoolPage(parents, 'invalid').offset, 0);
});
test('school reads use the same caller scope for summaries and assignments', async () => {
  const calls = [];
  const client = { rpc: async (name, args) => { calls.push([name, args]); return { data: [], error: null }; } };
  const result = await readSchool(client, parent('approved-membership'));
  assert.equal(result.ok, true);
  assert.equal(calls.length, 2);
  assert.ok(calls.every(([,args]) => args.p_membership === 'approved-membership'));
  assert.equal(calls[1][1].p_pending, false);
});
test('revoked or failed school reads discard partial results instead of claiming no assignments', async () => {
  for (const failed of ['parent_child_summary', 'learning_assignment_list']) {
    const client = { rpc: async name => name === failed ? { error: { code: '42501' }, data: null } : { error: null, data: [{ confidential: 'fixture' }] } };
    assert.deepEqual(await readSchool(client, parent('revoked')), { ok: false, children: [], assignments: [] });
  }
});

test('network failures remain isolated to the affected school', async () => {
  const client = { rpc: async () => { throw new Error('unavailable'); } };
  assert.deepEqual(await readSchool(client, parent('school')), { ok: false, children: [], assignments: [] });
});

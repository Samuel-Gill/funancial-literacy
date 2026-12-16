// Only run against disposable, locally seeded Supabase with the documented synthetic staging window.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { requestCode } from '../src/lib/admin/mail.mjs';
import { stagingProof } from '../src/lib/auth/staging.mjs';

const env = process.env,
  url = env.NEXT_PUBLIC_SUPABASE_URL,
  key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
assert.equal(url, 'http://127.0.0.1:54321');
assert.equal(env.FL_STAGING_PROJECT, 'local');
assert.ok(key && env.SUPABASE_LOCAL_SERVICE_ROLE_KEY && stagingProof(env, 'test'));
const tag = randomUUID().slice(0, 8),
  id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };
const root = createClient(url, env.SUPABASE_LOCAL_SERVICE_ROLE_KEY, { auth });
const seedPassword = 'LocalOnly-Funancial-2026!';
const password = randomUUID() + '!a9';
function ok(r) {
  if (r.error) throw Error('Unexpected local provider error ' + r.error.code + ' ' + r.error.message);
  return r.data;
}
async function sign(email, pass = password, prove = true) {
  const client = createClient(url, key, { auth });
  const data = ok(await client.auth.signInWithPassword({ email, password: pass }));
  const headers = prove ? { 'x-fl-staging-proof': stagingProof(env, data.user.id) } : {};
  return createClient(url, key, {
    auth,
    global: { headers: { ...headers, Authorization: 'Bearer ' + data.session.access_token } },
  });
}
const rpc = async (c, fn, args) => ok(await c.rpc(fn, args));
async function denied(c, fn, args, code) {
  const r = await c.rpc(fn, args);
  assert.ok(r.error, fn + ' unexpectedly succeeded');
  assert.ok(
    [
      '42501',
      '22023',
      '22P02',
      'FL001',
      'FL002',
      'FL003',
      'FL004',
      'FL005',
      'FL006',
      'FL007',
      '23505',
    ].includes(r.error.code),
    fn + ' ' + r.error.code,
  );
  if (code) assert.equal(r.error.code, code, fn);
}
const address = (label) => label + '-' + tag + '@test.funancial.invalid';
async function identity(email, request) {
  return ok(
    await root.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      ...(request ? { app_metadata: { fl_request: request } } : {}),
    }),
  ).user.id;
}
const districtEmail = 'district_admin@funancial.invalid';
const d = await sign(districtEmail, seedPassword),
  base = { p_membership: id(31) };
const noProof = await sign(districtEmail, seedPassword, false);
await denied(noProof, 'admin_directory', { ...base, p_view: 'users' }, '42501');
await denied(noProof, 'admin_overview', base, '42501');
const directory = (c, mid, view, filter = {}) =>
  rpc(c, 'admin_directory', { p_membership: mid, p_view: view, p_filter: filter });
const addOrg = async (parent, kind, name) =>
  rpc(d, 'admin_create_organization', {
    ...base,
    p_id: randomUUID(),
    p_parent: parent,
    p_kind: kind,
    p_name: name + ' ' + tag,
  });
const school = await addOrg(id(30), 'school', 'Test school');
const one = await addOrg(school, 'class', 'First classroom'),
  two = await addOrg(school, 'class', 'Second classroom');
const create = async (c, mid, label, payload) => {
  const email = address(label),
    p_id = randomUUID(),
    p_membership = mid;
  const prepare = { p_membership, p_id, p_email: email, p_payload: { name: label + ' ' + tag, ...payload } };
  const finish = { p_membership, p_id };
  assert.equal(await rpc(c, 'admin_prepare_account', prepare), 'create');
  await denied(c, 'admin_finish_account', finish, 'FL006');
  await denied(
    c,
    'admin_prepare_account',
    { ...prepare, p_payload: { ...prepare.p_payload, name: 'Different' } },
    'FL006',
  );
  const uid = await identity(email, p_id);
  // A simulated interruption after Auth creation can be resumed by the same actor.
  assert.equal(await rpc(c, 'admin_prepare_account', prepare), 'resume');
  const [a, b] = await Promise.all([
    rpc(c, 'admin_finish_account', finish),
    rpc(c, 'admin_finish_account', finish),
  ]);
  assert.equal(a, b);
  assert.equal(await rpc(c, 'admin_prepare_account', prepare), 'complete');
  assert.equal(await rpc(c, 'admin_finish_account', finish), a);
  return { uid, mid: a, client: await sign(email), email };
};
const admin = await create(d, id(31), 'admin', { role: 'school_admin', school, organization: school });
const a = admin.client,
  actor = { p_membership: admin.mid };
await denied(d, 'admin_set_active', { ...base, p_target: admin.mid, p_active: false }, 'FL001');
await denied(a, 'admin_set_active', { ...actor, p_target: admin.mid, p_active: false }, '42501');
await denied(
  a,
  'admin_prepare_account',
  {
    ...actor,
    p_id: randomUUID(),
    p_email: address('bad'),
    p_payload: { role: 'school_admin', organization: school, school, name: 'Denied' },
  },
  '42501',
);
await denied(
  a,
  'admin_create_organization',
  { ...actor, p_id: randomUUID(), p_kind: 'class', p_name: 'Denied', p_parent: id(7) },
  '22023',
);
await denied(a, 'admin_directory', { ...actor, p_view: 'users', p_filter: { school: 'invalid' } }, '22P02');
assert.deepEqual(await directory(a, admin.mid, 'users', { school: id(3) }), []);
const teacher = await create(a, admin.mid, 'teacher', { role: 'teacher', school, organization: one });
const second = await create(a, admin.mid, 'other-teacher', { role: 'teacher', school, organization: two });
const guardian = await create(a, admin.mid, 'family', { role: 'parent', school, organization: school });
const unlinked = await create(a, admin.mid, 'unlinked', { role: 'parent', school, organization: school });
const learner = await create(a, admin.mid, 'student', {
  role: 'student',
  school,
  organization: one,
  term: '2026',
  grade: '5',
  guardian: guardian.mid,
});
const subject = { ...actor, p_target: learner.mid };
const t = { p_membership: teacher.mid },
  s = { p_membership: learner.mid },
  g = { p_membership: guardian.mid };
const roster = async () => directory(a, admin.mid, 'users', { target: learner.mid });
const [before] = await roster();
assert.equal(before.grade, 5);
assert.equal(
  (
    await directory(a, admin.mid, 'users', {
      role: 'student',
      active: true,
      grade: 5,
      class: one,
      school,
      q: learner.email,
    })
  ).length,
  1,
);
assert.equal((await directory(a, admin.mid, 'users', { role: 'student', grade: 1 })).length, 0);
assert.equal((await directory(a, admin.mid, 'guardians', { target: guardian.mid })).length, 1);
await denied(teacher.client, 'admin_directory', { ...t, p_view: 'users' }, '42501');
await denied(teacher.client, 'admin_request_mail', subject, '42501');
await denied(guardian.client, 'admin_overview', g, '42501');
await denied(learner.client, 'admin_overview', s, '42501');
await denied(
  a,
  'admin_guardian_link',
  { ...actor, p_guardian: guardian.mid, p_student: id(21), p_authorized: true },
  '42501',
);
await denied(a, 'admin_add_role', { ...subject, p_role: 'teacher', p_org: two }, '42501');
const assign = {
  ...t,
  p_id: randomUUID(),
  p_title: 'Practice',
  p_due: null,
  p_items: ['penny-parade'],
  p_instructions: 'Count.',
  p_student: learner.mid,
};
await denied(teacher.client, 'create_learning_assignment', assign, '22023');
const edit = {
  ...subject,
  p_name: 'River ' + tag,
  p_revision: before.revision,
  p_grade: 1,
  p_term: 'Autumn',
  p_class: one,
  p_move: false,
  p_reason: 'Correct placement',
};
await denied(a, 'admin_edit_profile', { ...edit, p_grade: 6 }, '22023');
await denied(a, 'admin_edit_profile', { ...edit, p_target: id(11) }, '42501');
await denied(a, 'admin_edit_profile', { ...edit, p_class: id(4), p_move: true }, '22023');
await denied(a, 'admin_edit_profile', { ...edit, p_class: id(8), p_move: true }, '22023');
await denied(teacher.client, 'admin_edit_profile', { ...edit, ...t }, '42501');
const updates = await Promise.all([a.rpc('admin_edit_profile', edit), a.rpc('admin_edit_profile', edit)]);
assert.deepEqual(updates.map((x) => x.error?.code ?? 'ok').sort(), ['FL002', 'ok']);
const [after] = await roster();
assert.equal(after.enrollment_id, before.enrollment_id);
assert.equal(after.grade, 1);
assert.equal(after.email, learner.email);
assert.equal((await rpc(learner.client, 'my_workspaces', {}))[0].id, learner.mid);
const changes = await directory(a, admin.mid, 'audit', { target: learner.mid });
const entry = changes.find((e) => e.action === 'admin.profile.correct');
assert.equal(entry.previous_values.grade, 5);
assert.equal(entry.new_values.grade, 1);
assert.equal(entry.actor, 'You');
assert.equal((await rpc(guardian.client, 'parent_child_summary', g))[0].grade, 1);
const items = JSON.parse(readFileSync(new URL('../public/content/grade1-practice-v1.json', import.meta.url)));
assert.equal(items.length, 17);
for (const item of items) {
  assert.equal(
    await rpc(learner.client, 'record_practice', {
      ...s,
      p_event: randomUUID(),
      p_item: item.id,
      p_version: item.version,
      p_response: item.answer,
    }),
    true,
  );
}
const task = await rpc(teacher.client, 'create_learning_assignment', assign);
assert.equal(task, assign.p_id);
const [recipient] = await rpc(learner.client, 'learning_assignment_list', s);
const detail = { p_recipient: recipient.recipient_id };
for (const peer of [second, unlinked])
  await denied(peer.client, 'learning_assignment_detail', { p_membership: peer.mid, ...detail }, '42501');
const move = {
  ...edit,
  p_revision: after.revision,
  p_class: two,
  p_move: true,
  p_reason: 'Approved same school move',
};
await denied(a, 'admin_edit_profile', move, 'FL004');
await denied(a, 'admin_edit_profile', { ...edit, p_grade: 3, p_revision: after.revision }, 'FL004');
await rpc(learner.client, 'submit_learning_assignment', {
  ...s,
  ...detail,
  p_round: 1,
  p_answers: { 'penny-parade': '5' },
});
await rpc(teacher.client, 'review_learning_assignment', {
  ...t,
  ...detail,
  p_round: 1,
  p_decision: 'reviewed',
  p_feedback: 'Well done',
  p_share_parent: true,
});
const update = { ...edit, p_name: 'Fern ' + tag, p_revision: after.revision, p_term: 'Fall' };
// Repeat the correction after real practice and review evidence already exist.
await rpc(a, 'admin_edit_profile', { ...update, p_grade: 5 });
await denied(teacher.client, 'create_learning_assignment', { ...assign, p_id: randomUUID() }, '22023');
await rpc(a, 'admin_edit_profile', { ...update, p_revision: (await roster())[0].revision });
assert.equal((await roster())[0].enrollment_id, before.enrollment_id);
assert.equal(
  (await rpc(guardian.client, 'learning_assignment_detail', { ...g, ...detail })).history[0].feedback,
  'Well done',
);
assert.equal((await rpc(learner.client, 'practice_progress', s))[0].correct_activities, 17);
await rpc(a, 'admin_edit_profile', {
  ...move,
  p_name: update.p_name,
  p_term: update.p_term,
  p_revision: (await roster())[0].revision,
});
await denied(teacher.client, 'learning_assignment_detail', { ...t, ...detail }, '42501');
await denied(second.client, 'learning_assignment_detail', { p_membership: second.mid, ...detail }, '42501');
assert.equal((await rpc(teacher.client, 'teacher_roster_summary', t)).length, 0);
assert.equal(
  (await rpc(second.client, 'teacher_roster_summary', { p_membership: second.mid }))[0].activities,
  17,
);
assert.equal((await rpc(guardian.client, 'parent_child_summary', g))[0].learner_name, update.p_name);
const link = { ...actor, p_guardian: guardian.mid, p_student: learner.mid };
await rpc(a, 'admin_guardian_link', { ...link, p_authorized: false });
assert.deepEqual(await rpc(guardian.client, 'parent_child_summary', g), []);
await rpc(a, 'admin_guardian_link', { ...link, p_authorized: true });
await rpc(a, 'admin_set_active', { ...subject, p_active: false });
assert.deepEqual(await rpc(learner.client, 'my_workspaces', {}), []);
await denied(learner.client, 'student_home_overview', s, '42501');
await rpc(a, 'admin_set_active', { ...subject, p_active: true });
assert.deepEqual(await rpc(guardian.client, 'parent_child_summary', g), []);
const role = { ...actor, p_target: teacher.mid, p_role: 'teacher', p_org: two };
await denied(a, 'admin_add_role', { ...role, p_role: 'school_admin', p_org: school }, '42501');
await denied(a, 'admin_add_role', { ...role, p_org: id(4) }, '42501');
await rpc(a, 'admin_add_role', role);
assert.equal((await rpc(teacher.client, 'my_workspaces', {})).length, 2);
await denied(a, 'admin_add_role', role, '23505');
await denied(a, 'admin_request_mail', { ...actor, p_target: teacher.mid }, 'FL007');
const duplicate = {
  ...actor,
  p_id: randomUUID(),
  p_email: teacher.email,
  p_payload: { role: 'teacher', name: 'Duplicate', school, organization: one },
};
assert.equal(await rpc(a, 'admin_prepare_account', duplicate), 'create');
await denied(a, 'admin_finish_account', { ...actor, p_id: duplicate.p_id }, 'FL006');
const platform = await sign('platform_admin@funancial.invalid', seedPassword);
await denied(platform, 'admin_directory', { p_membership: id(32), p_view: 'users' }, '42501');
const district = await create(platform, id(32), 'district', {
  role: 'district_admin',
  district: 'Isolated district ' + tag,
});
assert.equal((await directory(district.client, district.mid, 'overview')).users, 0);
await denied(district.client, 'admin_edit_profile', { ...edit, p_membership: district.mid }, '42501');
await denied(
  platform,
  'admin_prepare_account',
  {
    p_membership: id(32),
    p_id: randomUUID(),
    p_email: address('bad'),
    p_payload: { role: 'platform_admin', name: 'Denied', district: 'Denied' },
  },
  '42501',
);
// Only the originating platform actor may request a code for this new district.
const platformTarget = { p_membership: id(32), p_target: district.mid };
assert.ok((await directory(platform, id(32), 'requests')).some((row) => row.target === district.mid));
assert.equal(await rpc(platform, 'admin_request_mail', platformTarget), district.email);
await denied(platform, 'admin_request_mail', { ...platformTarget, p_target: id(31) }, 'FL007');
await denied(platform, 'admin_request_mail', { ...platformTarget, p_target: learner.mid }, 'FL007');
await denied(platform, 'admin_set_active', { ...platformTarget, p_active: false }, '42501');
await denied(platform, 'admin_directory', { p_membership: id(32), p_view: 'audit' }, '42501');
// A lost provider response and a concurrent replay must never count as success.
const attempt = (initial, send) =>
  requestCode(
    initial,
    () =>
      a.rpc('admin_request_mail', {
        ...actor,
        p_target: learner.mid,
        p_initial: initial,
      }),
    send,
  );
const sent = [];
const lost = async (to) => {
  sent.push(to);
  throw Error('Simulated interruption');
};
const results = await Promise.all([attempt(true, lost), attempt(true, lost)]);
assert.deepEqual(results.sort(), ['replay', 'unknown']);
assert.deepEqual(sent, [learner.email]);
assert.equal(
  await attempt(false, async (to) => {
    sent.push(to);
    return { data: {}, error: null };
  }),
  'accepted',
);
assert.deepEqual(sent, [learner.email, learner.email]);
const replay = { ...actor, p_target: learner.mid, p_initial: true };
assert.equal(await rpc(a, 'admin_request_mail', replay), null);
assert.equal(await rpc(a, 'admin_request_mail', subject), learner.email);
await denied(a, 'admin_request_mail', subject, 'FL005');
// Losing authority after the provider call leaves an unassigned identity and no partial membership.
const stalled = {
  ...actor,
  p_id: randomUUID(),
  p_email: address('stalled'),
  p_payload: { role: 'teacher', name: 'Pending', school, organization: one },
};
assert.equal(await rpc(a, 'admin_prepare_account', stalled), 'create');
const stalledUid = await identity(stalled.p_email, stalled.p_id);
await create(d, id(31), 'replacement', { role: 'school_admin', school, organization: school });
await rpc(d, 'admin_set_active', { ...base, p_target: admin.mid, p_active: false });
await denied(a, 'admin_finish_account', { ...actor, p_id: stalled.p_id }, '42501');
await denied(a, 'admin_directory', { ...actor, p_view: 'users' }, '42501');
assert.deepEqual(ok(await root.from('memberships').select('id').eq('user_id', stalledUid)), []);
await denied(
  d,
  'admin_roster',
  {
    ...base,
    p_id: randomUUID(),
    p_rows: [
      {
        user_id: stalledUid,
        role: 'teacher',
        display_name: 'Pending',
        organization_id: one,
        grade: '',
        term: '',
      },
    ],
    p_preview: false,
  },
  '22023',
);
await rpc(d, 'admin_set_active', { ...base, p_target: admin.mid, p_active: true });
assert.ok(await rpc(a, 'admin_finish_account', { ...actor, p_id: stalled.p_id }));
const assigned = ok(await root.from('memberships').select('id').eq('user_id', stalledUid));
assert.equal(assigned.length, 1);
console.log(
  'Local lifecycle, grade correction, concurrency, all 17 activities, transfer, isolation, and policy checks passed.',
);

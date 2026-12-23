import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const root = new URL('../',import.meta.url);
const read = (p) => readFileSync(new URL(p, root),'utf8');
test('v0.2 brand registry, icons and source artwork exist',()=>{
  const manifest = JSON.parse(read('public/brand/manifest.json'));
  for(const asset of [manifest.logo,manifest.mascot]) assert.ok(existsSync(new URL('public'+asset.path,root)),asset.path);
  for(const name of ['apple-touch-icon.png','favicon-16.png','favicon-32.png','icon-192.png','icon-512.png','logo-round-light.png','mascot-core.png']) assert.ok(existsSync(new URL('public/brand/'+name,root)),name);
});
test('v0.2 dashboard dependencies and migration are included',()=>{
  const sql = read('supabase/migrations/202612040001_v02_portals.sql');
  for(const rpc of ['student_home_overview','teacher_roster_summary','teacher_skill_summary','parent_child_summary']) assert.ok(sql.includes('function public.'+rpc+'('),rpc);
  assert.ok(existsSync(new URL('src/lib/content/dashboard.ts',root)));
  // v0.5 renders workbook page labels in the lesson activity list. Keep this
  // assertion on the screen that now owns those labels instead of the old
  // student dashboard implementation.
  const lesson = read('src/app/student/lesson/page.tsx');
  assert.ok(lesson.includes('activity.page'));
  assert.ok(!lesson.includes('activity.workbook_page'));
});

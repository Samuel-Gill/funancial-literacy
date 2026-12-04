import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const migration=read('supabase/migrations/202612040002_v03_assignments.sql');
test('assignment migration ships private tables, grants and closed direct access',()=>{
 for(const table of ['assignments','assignment_items','assignment_recipients','assignment_submissions','assignment_reviews']){
  assert.ok(migration.includes(`create table private.${table} (`));assert.ok(migration.includes(`alter table private.${table} enable row level security`));
 }
 assert.match(migration,/revoke all on private\.assignments,.*from public,anon,authenticated/);
 assert.match(migration,/primary key\(recipient_id,round\)/);
 assert.match(migration,/grant execute on function public\.create_learning_assignment/);
});
test('assignment workflow routes and database contracts are present',()=>{
 const actions=read('src/app/learning/actions.ts'),page=read('src/app/learning/page.tsx');
 for(const rpc of ['create_learning_assignment','submit_learning_assignment','review_learning_assignment','learning_assignment_list','learning_assignment_detail','teacher_learner_practice']){
  assert.ok(migration.includes(`function public.${rpc}(`));assert.ok((actions+page).includes(`rpc('${rpc}'`));
 }
 for(const p of ['src/components/assignment-forms.tsx','src/lib/learning/types.ts','scripts/test-local-assignments.mjs'])assert.ok(existsSync(new URL('../'+p,import.meta.url)));
 assert.match(read('src/app/adult/page.tsx'),/Create assignment/);assert.match(read('src/app/student/page.tsx'),/Open my tasks/);
});
test('review privacy and immutable round history are explicit in the migration',()=>{
 assert.match(migration,/case when m\.role='teacher' then s\.evidence else null end/);
 assert.match(migration,/case when m\.role<>'parent' or v\.share_parent then v\.feedback else null end/);
 assert.match(migration,/for update/);assert.match(migration,/p_round<>r\.round/);
 assert.doesNotMatch(migration,/delete from private\.assignment_/i);
});

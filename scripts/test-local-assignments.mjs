// Run only on disposable, seeded local Supabase. Never point this at staging or production.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if(!url||!key||!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw Error('Local-only assignment test');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
async function login(name){const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const r=await c.auth.signInWithPassword({email:`${name}@funancial.invalid`,password:'LocalOnly-Funancial-2026!'});assert.ifError(r.error);return c;}
const [student,teacher,parent,other]=await Promise.all(['student','teacher','parent','other'].map(login));
async function ok(c,fn,args){const r=await c.rpc(fn,args);assert.ifError(r.error);return r.data;}
async function denied(c,fn,args){const r=await c.rpc(fn,args);assert.ok(r.error,`${fn} unexpectedly allowed`);}
const assignment={p_membership:id(12),p_id:randomUUID(),p_title:'Test counting and choices',p_instructions:'Try both activities.',p_due:null,p_items:['penny-parade','needs'],p_student:id(11)};
await denied(parent,'create_learning_assignment',{...assignment,p_membership:id(13)});
await denied(teacher,'create_learning_assignment',{...assignment,p_id:randomUUID(),p_student:id(21)});
await denied(teacher,'create_learning_assignment',{...assignment,p_id:randomUUID(),p_items:['needs','needs']});
assert.equal(await ok(teacher,'create_learning_assignment',assignment),assignment.p_id);
assert.equal(await ok(teacher,'create_learning_assignment',assignment),assignment.p_id);
await denied(teacher,'create_learning_assignment',{...assignment,p_title:'Changed payload'});
const list=await ok(student,'learning_assignment_list',{p_membership:id(11)});
const targets=list.filter(r=>r.assignment_id===assignment.p_id);assert.equal(targets.length,1);const recipient=targets[0].recipient_id;
const detail=n=>({p_membership:id(n),p_recipient:recipient});
assert.equal((await ok(student,'learning_assignment_detail',detail(11))).status,'assigned');
await denied(other,'learning_assignment_detail',detail(21));await denied(other,'learning_assignment_detail',detail(11));
await denied(parent,'teacher_learner_practice',{p_membership:id(13),p_student:id(11)});
await denied(teacher,'teacher_learner_practice',{p_membership:id(12),p_student:id(21)});
const submit={...detail(11),p_round:1,p_answers:{'penny-parade':'3',needs:'Clean water'}};
await denied(parent,'submit_learning_assignment',{...submit,p_membership:id(13)});
await denied(student,'submit_learning_assignment',{...submit,p_answers:{needs:'Clean water'}});
await denied(student,'submit_learning_assignment',{...submit,p_answers:{'penny-parade':'fake',needs:'Clean water'}});
assert.equal(await ok(student,'submit_learning_assignment',submit),true);
assert.equal(await ok(student,'submit_learning_assignment',submit),true);
await denied(student,'submit_learning_assignment',{...submit,p_answers:{'penny-parade':'5',needs:'Clean water'}});
let d=await ok(teacher,'learning_assignment_detail',detail(12));assert.equal(d.status,'submitted');assert.equal(d.history[0].correct_count,1);assert.equal(d.history[0].evidence.length,2);
const pending=await ok(teacher,'learning_assignment_list',{p_membership:id(12),p_pending:true});assert.ok(pending.some(x=>x.recipient_id===recipient));
d=await ok(parent,'learning_assignment_detail',detail(13));assert.equal(d.history[0].evidence,null);
const review={...detail(12),p_round:1,p_decision:'revision_requested',p_feedback:'Count slowly and try again.',p_share_parent:false};
await denied(student,'review_learning_assignment',{...review,p_membership:id(11)});
assert.equal(await ok(teacher,'review_learning_assignment',review),true);
assert.equal(await ok(teacher,'review_learning_assignment',review),true);
d=await ok(student,'learning_assignment_detail',detail(11));assert.equal(d.round,2);assert.equal(d.status,'revision_requested');assert.equal(d.history[0].feedback,review.p_feedback);
d=await ok(parent,'learning_assignment_detail',detail(13));assert.equal(d.history[0].feedback,null);
assert.equal(await ok(student,'submit_learning_assignment',{...submit,p_round:2,p_answers:{'penny-parade':'5',needs:'Clean water'}}),true);
assert.equal(await ok(teacher,'review_learning_assignment',{...review,p_round:2,p_decision:'reviewed',p_feedback:'Great improvement!',p_share_parent:true}),true);
d=await ok(parent,'learning_assignment_detail',detail(13));assert.equal(d.status,'reviewed');assert.equal(d.history.length,2);assert.equal(d.history[0].feedback,'Great improvement!');assert.equal(d.history[1].feedback,null);
await denied(student,'submit_learning_assignment',{...submit,p_round:3});
assert.ok((await student.from('assignment_recipients').select('*')).error);
console.log('Assignment creation, scope, scoring, revisions, feedback visibility and replay checks passed.');

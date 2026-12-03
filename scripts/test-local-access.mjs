// Integration test against seeded local Supabase, never run on production.
import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {createClient} from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if(!url||!key||!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw Error('Local-only test');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
async function login(name){const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {error}=await c.auth.signInWithPassword({email:`${name}@funancial.invalid`,password:'LocalOnly-Funancial-2026!'});assert.ifError(error);return c;}
const student=await login('student'),other=await login('other'),teacher=await login('teacher'),parent=await login('parent');
const event=randomUUID(),payload={p_membership:id(11),p_event:event,p_item:'penny-parade',p_version:1,p_response:'5'};
let r=await student.rpc('record_practice',payload);assert.ifError(r.error);assert.equal(r.data,true);
r=await student.rpc('record_practice',payload);assert.ifError(r.error);assert.equal(r.data,true);
assert.ok((await student.rpc('record_practice',{...payload,p_response:'3'})).error);
assert.ok((await other.rpc('record_practice',payload)).error);
assert.ok((await teacher.rpc('record_practice',payload)).error);
assert.ok((await parent.rpc('practice_progress',{p_membership:id(21)})).error);
for(const [c,n] of [[teacher,12],[parent,13]]){r=await c.rpc('practice_progress',{p_membership:id(n)});assert.ifError(r.error);assert.deepEqual(r.data.map(x=>x.student_membership_id),[id(11)]);}
r=await other.from('memberships').select('id').eq('id',id(11));assert.ifError(r.error);assert.deepEqual(r.data,[]);
assert.ok((await student.from('practice_responses').insert({event_id:randomUUID()})).error);
console.log('Local authorization, isolation, scoring and replay checks passed.');

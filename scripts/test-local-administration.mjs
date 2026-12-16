// Disposable local Supabase ONLY. Requires the foundation seed and TOTP support.
import assert from 'node:assert/strict';
import {randomUUID,createHmac} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,service=process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY;
if(!url||!key||!service||!['localhost','127.0.0.1'].includes(new URL(url).hostname))throw Error('Local-only administration test');
const options={auth:{persistSession:false,autoRefreshToken:false}};
const root=createClient(url,service,options),password='LocalOnly-Funancial-2026!',tag=randomUUID().slice(0,8);
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
function ok(r){assert.ifError(r.error);return r.data;}
async function rpc(c,fn,args){return ok(await c.rpc(fn,args));}
async function denied(c,fn,args){const r=await c.rpc(fn,args);assert.ok(r.error,`${fn} unexpectedly allowed`);}
async function user(name){const email=`${name}-${tag}@funancial.invalid`;const u=ok(await root.auth.admin.createUser({email,password,email_confirm:true})).user;assert.ok(u);return {uid:u.id,email};}
async function login(email){const c=createClient(url,key,options);ok(await c.auth.signInWithPassword({email,password}));return c;}
function totp(secret){const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let buffer=0,bits=0;const out=[];for(const char of secret.toUpperCase().replace(/=+$/,'')){const digit=alphabet.indexOf(char);assert.ok(digit>=0);buffer=(buffer<<5)|digit;bits+=5;if(bits>=8){bits-=8;out.push((buffer>>bits)&255);}}const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const mac=createHmac('sha1',Buffer.from(out)).update(counter).digest();return String((mac.readUInt32BE(mac.at(-1)&15)&0x7fffffff)%1000000).padStart(6,'0');}
async function elevate(c){const f=ok(await c.auth.mfa.enroll({factorType:'totp'}));ok(await c.auth.mfa.challengeAndVerify({factorId:f.id,code:totp(f.totp.secret)}));}
const admin=await user('school-admin'),student=await user('new-student'),parent=await user('new-parent');
const mid=randomUUID();ok(await root.from('memberships').insert({id:mid,tenant_id:id(1),user_id:admin.uid,organization_id:id(3),role:'school_admin'}));
const c=await login(admin.email),teacher=await login('teacher@funancial.invalid');
const base={p_membership:mid};await denied(c,'admin_overview',base);await elevate(c);
await denied(teacher,'admin_overview',{p_membership:id(12)});await denied(teacher,'admin_overview',base);
const view=await rpc(c,'admin_overview',base);assert.ok(view.organizations.some(o=>o.id===id(4)));assert.ok(!view.organizations.some(o=>o.id===id(8)));
const classId=randomUUID();await rpc(c,'admin_create_organization',{...base,p_id:classId,p_parent:id(3),p_kind:'class',p_name:'Test class '+tag});
await denied(c,'admin_create_organization',{...base,p_id:randomUUID(),p_parent:id(7),p_kind:'class',p_name:'Forbidden'});
const row={user_id:student.uid,organization_id:classId,role:'student',display_name:'New Explorer '+tag,grade:'1',term:'demo'};
const request=randomUUID();assert.equal(await rpc(c,'admin_roster',{...base,p_id:request,p_rows:[row],p_preview:true}),1);
assert.equal((await rpc(c,'admin_overview',base)).members.some(x=>x.display_name==='New Explorer '+tag),false);
await denied(c,'admin_roster',{...base,p_id:randomUUID(),p_rows:[row,{...row,user_id:parent.uid,organization_id:id(8)}],p_preview:false});
assert.equal((await rpc(c,'admin_overview',base)).members.some(x=>x.display_name==='New Explorer '+tag),false);
await denied(c,'admin_roster',{...base,p_id:randomUUID(),p_rows:[{...row,role:'school_admin',organization_id:id(3),grade:'',term:''}],p_preview:false});
const rows=[row,{user_id:parent.uid,organization_id:id(3),role:'parent',display_name:'New Guardian '+tag,grade:'',term:''}];
assert.equal(await rpc(c,'admin_roster',{...base,p_id:request,p_rows:rows,p_preview:false}),2);
assert.equal(await rpc(c,'admin_roster',{...base,p_id:request,p_rows:rows,p_preview:false}),2);
await denied(c,'admin_roster',{...base,p_id:request,p_rows:[row],p_preview:false});
const people=(await rpc(c,'admin_overview',base)).members;const s=people.find(x=>x.display_name==='New Explorer '+tag),g=people.find(x=>x.display_name==='New Guardian '+tag);assert.ok(s&&g);
await rpc(c,'admin_guardian_link',{...base,p_guardian:g.id,p_student:s.id,p_authorized:true});
await denied(c,'admin_guardian_link',{...base,p_guardian:g.id,p_student:id(21),p_authorized:true});
const pc=await login(parent.email);assert.equal((await rpc(pc,'parent_child_summary',{p_membership:g.id})).length,1);
await rpc(c,'admin_set_active',{...base,p_target:s.id,p_active:false});assert.equal((await rpc(pc,'parent_child_summary',{p_membership:g.id})).length,0);
await rpc(c,'admin_set_active',{...base,p_target:s.id,p_active:true});assert.equal((await rpc(pc,'parent_child_summary',{p_membership:g.id})).length,0);
await denied(c,'admin_set_active',{...base,p_target:id(21),p_active:false});
assert.ok((await teacher.from('organizations').select('id')).error);console.log('Local administration integration assertions passed. Reset disposable local DB before rerunning.');

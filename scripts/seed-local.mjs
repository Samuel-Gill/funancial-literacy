import {createClient} from '@supabase/supabase-js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL; const key=process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY;
if(!url||!key||!['127.0.0.1','localhost'].includes(new URL(url).hostname))throw Error('Local-only seed: set local Supabase URL and service key.');
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const check=({data,error})=>{if(error)throw error;return data;};
const u=(n)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const password='LocalOnly-Funancial-2026!';
const accounts=[['student',11,4],['teacher',12,4],['parent',13,3],['other',21,8],['district_admin',31,30],['platform_admin',32,30]];
for(const [name,n,org] of accounts){
 const email=`${name}@funancial.invalid`;const existing=check(await db.auth.admin.listUsers({page:1,perPage:1000})).users.find(x=>x.email===email);
 const user=existing??check(await db.auth.admin.createUser({email,password,email_confirm:true})).user;
 if(!user)throw Error('User missing');
 check(await db.from('tenants').upsert([{id:u(1),name:'Demo Learning District'},{id:u(2),name:'Other Test District'}]));
 check(await db.from('organizations').upsert([{id:u(30),tenant_id:u(1),kind:'district',name:'Demo Learning District'},{id:u(3),tenant_id:u(1),parent_id:u(30),kind:'school',name:'Demo Elementary'},{id:u(4),tenant_id:u(1),parent_id:u(3),kind:'class',name:'Class 1A'},{id:u(7),tenant_id:u(2),kind:'school',name:'Other Elementary'},{id:u(8),tenant_id:u(2),parent_id:u(7),kind:'class',name:'Class 1B'}]));
 const tid=name==='other'?2:1;
 check(await db.from('memberships').upsert({id:u(n),tenant_id:u(tid),organization_id:u(org),role:name==='other'?'student':name,user_id:user.id,active:true}));
 if(name==='student'||name==='other')check(await db.from('enrollments').upsert({id:u(n+100),tenant_id:u(tid),student_membership_id:u(n),school_id:u(tid===1?3:7),class_id:u(org),grade:1,term:'demo',active:true}));
}
check(await db.from('guardian_links').upsert({tenant_id:u(1),guardian_membership_id:u(13),student_membership_id:u(11),authorized:true}));
console.log('Synthetic local accounts ready. See README for sign-in instructions.');

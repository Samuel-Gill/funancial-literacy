'use server';
import {z} from 'zod';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {requireMembership} from '@/lib/auth/context';
import {parseRoster} from '@/lib/admin/csv.mjs';
import {adminUrl,type AdminState} from '@/lib/admin/types';
const uuid=z.uuid();
const row=z.object({user_id:uuid,organization_id:uuid,role:z.enum(['student','teacher','parent','school_admin']),display_name:z.string().trim().min(1).max(120),grade:z.enum(['','1','2','3','4','5']),term:z.string().trim().max(80)}).refine(r=>r.role==='student'?!!r.grade&&!!r.term:!r.grade&&!r.term);
export async function adminAction(previous:AdminState,form:FormData):Promise<AdminState>{
 const mId=uuid.safeParse(form.get('membership'));if(!mId.success)return {error:'Reload the administration workspace.'};
 const {client,m}=await requireMembership(mId.data,'adult');
 if(!['platform_admin','district_admin','school_admin'].includes(m.role))redirect('/workspace');
 const base={p_membership:m.id}; const op=form.get('operation');
 let fn:string; let args:Record<string,unknown>;
 if(op==='organization'){
  const v=z.object({id:uuid,parent:uuid,kind:z.enum(['school','class']),name:z.string().trim().min(1).max(150)}).safeParse({id:form.get('id'),parent:form.get('parent'),kind:form.get('kind'),name:form.get('name')});
  if(!v.success)return {error:'Choose a parent organization and enter a name.'};fn='admin_create_organization';args={p_id:v.data.id,p_parent:v.data.parent,p_kind:v.data.kind,p_name:v.data.name};
 }else if(op==='tenant'){
  const v=z.object({id:uuid,user:uuid,name:z.string().trim().min(1).max(150),label:z.string().trim().min(1).max(120)}).safeParse({id:form.get('id'),user:form.get('user_id'),name:form.get('name'),label:form.get('display_name')});
  if(!v.success||form.get('confirmed')!=='on')return {error:'Check the district name, verified account UUID and authorization confirmation.'};fn='admin_create_tenant';args={p_id:v.data.id,p_user:v.data.user,p_name:v.data.name,p_admin_name:v.data.label};
 }else if(op==='roster-preview'||op==='roster-apply'){
  const id=uuid.safeParse(op==='roster-apply'?previous.requestId:form.get('id'));if(!id.success)return {error:'Preview the roster again.'};
  let input:unknown;
  if(op==='roster-apply'){input=previous.preview;if(form.get('confirmed')!=='on')return {...previous,error:'Confirm identity reconciliation before applying.'};}
  else if(form.get('mode')==='csv'){try{input=parseRoster(form.get('csv'));}catch(e){return {error:e instanceof Error?e.message:'Invalid CSV.'};}}
  else{input=[Object.fromEntries(['user_id','organization_id','role','display_name','grade','term'].map(k=>[k,form.get(k)]))];}
  const v=z.array(row).min(1).max(100).safeParse(input);
  if(!v.success)return {error:'Check all UUIDs, roles, names, and student grade/term fields.'};
  const result=await client.rpc('admin_roster',{...base,p_id:id.data,p_rows:v.data,p_preview:op==='roster-preview'});
  if(result.error){console.error('[admin.roster]',{code:result.error.code});return {...(op==='roster-apply'?previous:{}),error:'Roster not saved. Check scope, existing memberships, confirmed Auth identities and duplicate rows. No partial roster is applied.'};}
  if(op==='roster-preview')return {preview:v.data,requestId:id.data};
  revalidatePath('/admin');redirect(`${adminUrl(m.id)}&notice=saved`);
 }else if(op==='active'){
  const target=uuid.safeParse(form.get('target'));const active=form.get('active');if(!target.success||!['true','false'].includes(String(active))||form.get('confirmed')!=='on')return {error:'Confirm the membership change.'};fn='admin_set_active';args={p_target:target.data,p_active:active==='true'};
 }else if(op==='guardian'){
  const v=z.object({guardian:uuid,student:uuid,authorized:z.enum(['true','false'])}).safeParse({guardian:form.get('guardian'),student:form.get('student'),authorized:form.get('authorized')});if(!v.success||form.get('confirmed')!=='on')return {error:'Select both accounts and confirm verified authority.'};fn='admin_guardian_link';args={p_guardian:v.data.guardian,p_student:v.data.student,p_authorized:v.data.authorized==='true'};
 }else return {error:'Unknown operation.'};
 const result=await client.rpc(fn,{...base,...args});
 if(result.error){console.error('[admin.mutation]',{operation:op,code:result.error.code});return {error:'Change not confirmed. Check your authorized scope, inputs and MFA session; reload before retrying.'};}
 revalidatePath('/admin');redirect(`${adminUrl(m.id)}&notice=saved`);
}

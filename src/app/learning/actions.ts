'use server';
import {z} from 'zod';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {requireMembership} from '@/lib/auth/context';
import {learningUrl} from '@/lib/learning/types';

const uuid=z.uuid();
const date=z.iso.date();
const validRound=z.coerce.number().int().min(1).max(100);
const createSchema=z.object({membership:uuid,id:uuid,title:z.string().trim().min(1).max(100),instructions:z.string().max(1000),due:z.union([date,z.literal('')]),student:z.union([uuid,z.literal('all')]),items:z.array(z.string().min(1).max(100)).min(1).max(17)});
export type CreateState={error?:string};
export async function createAssignment(_previous:CreateState,form:FormData):Promise<CreateState>{
 const v=createSchema.safeParse({membership:form.get('membership'),id:form.get('id'),title:form.get('title'),instructions:form.get('instructions'),due:form.get('due'),student:form.get('student'),items:form.getAll('items')});
 if(!v.success)return {error:'Check the title, due date, learner and selected activities.'};
 const p=v.data; const {client,m}=await requireMembership(p.membership,'adult');
 if(m.role!=='teacher')redirect('/workspace');
 const {error}=await client.rpc('create_learning_assignment',{p_membership:m.id,p_id:p.id,p_title:p.title,p_instructions:p.instructions,p_due:p.due||null,p_items:p.items,p_student:p.student==='all'?null:p.student});
 if(error){console.error('[learning.create]',{code:error.code});return {error:'Assignment not saved. Check that the selected learners are eligible and the due date is valid, or try again.'};}
 revalidatePath('/learning'); redirect(learningUrl(m.id,{notice:'created'}));
}
export type SubmitState={error?:string};
export async function submitAssignment(_previous:SubmitState,form:FormData):Promise<SubmitState>{
 const v=z.object({membership:uuid,recipient:uuid,round:validRound}).safeParse({membership:form.get('membership'),recipient:form.get('recipient'),round:form.get('round')});
 if(!v.success)return {error:'Reload the assignment and try again.'};
 const answers:Record<string,string>=Object.create(null);
 for(const [key,value] of form.entries())if(key.startsWith('answer:')){
   const id=key.slice(7); if(typeof value!=='string'||!id||id.length>100||value.length>150||Object.hasOwn(answers,id))return {error:'Invalid answer.'}; answers[id]=value;
 }
 if(!Object.keys(answers).length||Object.keys(answers).length>17)return {error:'Answer each activity first.'};
 const p=v.data; const {client,m}=await requireMembership(p.membership,'student');
 const {error}=await client.rpc('submit_learning_assignment',{p_membership:m.id,p_recipient:p.recipient,p_round:p.round,p_answers:answers});
 if(error){console.error('[learning.submit]',{code:error.code});return {error:'Your work was not confirmed saved. Check every answer, reconnect, and retry. Reload if the teacher changed the assignment.'};}
 revalidatePath('/learning'); revalidatePath('/student'); redirect(learningUrl(m.id,{recipient:p.recipient,notice:'submitted'}));
}
export async function reviewAssignment(_previous:SubmitState,form:FormData):Promise<SubmitState>{
 const v=z.object({membership:uuid,recipient:uuid,round:validRound,decision:z.enum(['reviewed','revision_requested']),feedback:z.string().trim().min(1).max(1000)}).safeParse({membership:form.get('membership'),recipient:form.get('recipient'),round:form.get('round'),decision:form.get('decision'),feedback:form.get('feedback')});
 if(!v.success)return {error:'Choose a decision and add feedback (1–1000 characters).'};
 const p=v.data; const {client,m}=await requireMembership(p.membership,'adult');
 if(m.role!=='teacher')redirect('/workspace');
 const {error}=await client.rpc('review_learning_assignment',{p_membership:m.id,p_recipient:p.recipient,p_round:p.round,p_decision:p.decision,p_feedback:p.feedback,p_share_parent:form.get('share_parent')==='on'});
 if(error){console.error('[learning.review]',{code:error.code});return {error:'Review not saved. Reload to check whether this submission has already been reviewed.'};}
 revalidatePath('/learning');redirect(learningUrl(m.id,{recipient:p.recipient,notice:'reviewed'}));
}

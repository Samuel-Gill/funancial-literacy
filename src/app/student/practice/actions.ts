'use server';
import {z} from 'zod';
import {requireMembership} from '@/lib/auth/context';
export type PracticeResult={state:'idle'|'saved'|'error';correct?:boolean;message?:string};
const schema=z.object({membership:z.uuid(),event:z.uuid(),item:z.string().max(100),version:z.literal('1'),answer:z.string().min(1).max(150)});
export async function submitPractice(_previous:PracticeResult,form:FormData):Promise<PracticeResult>{
 const parsed=schema.safeParse({membership:form.get('membership'),event:form.get('event'),item:form.get('item'),version:form.get('version'),answer:form.get('answer')});
 if(!parsed.success)return {state:'error',message:'Choose an answer first.'};
 const p=parsed.data; const {client,m}=await requireMembership(p.membership,'student');
 const {data,error}=await client.rpc('record_practice',{p_membership:m.id,p_event:p.event,p_item:p.item,p_version:1,p_response:p.answer});
 if(error||typeof data!=='boolean')return {state:'error',message:'Not saved. Reconnect or ask your teacher for help. Try the same answer again.'};
 return {state:'saved',correct:data};
}

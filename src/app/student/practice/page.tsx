import {randomUUID} from 'node:crypto';
import {requireMembership} from '@/lib/auth/context';
import {preferences} from '@/lib/theme/preferences';
import {Shell} from '@/components/shell';
import {PracticePlayer} from '@/components/practice-player';
import Link from 'next/link';
import items from '../../../../public/content/grade1-practice-v1.json';
export const dynamic='force-dynamic';
export default async function Practice({searchParams}:{searchParams:Promise<{membership?:string;item?:string;retry?:string}>}){
 const {membership,item,retry}=await searchParams;const {client,user,m}=await requireMembership(membership,'student');const p=await preferences(client,user.id,m.tenant_id,'student');const {data,error}=await client.rpc('practice_progress',{p_membership:m.id});if(error)throw Error('Cannot load practice eligibility');
 if(!data?.length)return <Shell kind="student" p={p} membership={m.id}><h1>More adventures are coming!</h1><p>Grade 1 practice requires an active Grade 1 enrollment.</p></Shell>;
 const index=item===undefined?0:items.findIndex(i=>i.id===item);if(index<0)return <Shell kind="student" p={p} membership={m.id}><h1>Activity not found</h1><Link href={`/student?membership=${m.id}`}>Money Map</Link></Shell>;
 const current=items[index];const event=randomUUID();const {answer:_answer,...safe}=current;void _answer;
 return <Shell kind="student" p={p} membership={m.id}><Link href={`/student?membership=${m.id}`}>← Money Map</Link><PracticePlayer key={`${current.id}-${retry??''}`} item={safe} membership={m.id} event={event} index={index} total={items.length} next={items[index+1]?.id??null}/></Shell>;
}

import {randomUUID} from 'node:crypto';
import {requireMembership} from '@/lib/auth/context';
import {preferences} from '@/lib/theme/preferences';
import {Shell} from '@/components/shell';
import {PracticePlayer} from '@/components/practice-player';
import type {PracticeItem} from '@/components/practice-player';
import Link from 'next/link';
import items from '@/content/grade1-practice-v1.json';
import lessonData from '@/content/grade1-lessons-v1.json';
export const dynamic='force-dynamic';
export default async function Practice({searchParams}:{searchParams:Promise<{membership?:string;item?:string;retry?:string;lesson?:string}>}){
 const {membership,item,retry,lesson:lessonId}=await searchParams;const {client,user,m}=await requireMembership(membership,'student');const p=await preferences(client,user.id,m.tenant_id,'student');const {data,error}=await client.rpc('practice_progress',{p_membership:m.id});if(error)throw Error('Cannot load practice eligibility');
 if(!data?.length)return <Shell kind="student" p={p} membership={m}><h1>More adventures are coming!</h1><p>Grade 1 practice requires an active Grade 1 enrollment.</p></Shell>;
 const lesson=lessonId?lessonData.lessons.find(x=>x.id===lessonId):undefined;
 const pathway=lesson?.activity_ids.map(id=>items.find(x=>x.id===id)).filter((x):x is typeof items[number]=>!!x)??items;
 const index=item===undefined?0:pathway.findIndex(i=>i.id===item);if(index<0)return <Shell kind="student" p={p} membership={m}><h1>Activity not found</h1><Link href={lesson?`/student/lesson?membership=${m.id}&lesson=${lesson.id}`:`/student?membership=${m.id}`}>Back to learning</Link></Shell>;
 const current=pathway[index];const event=randomUUID();const {answer:_answer,choices:_choices,...safe}=current;void _answer;void _choices;
 const choices=current.interaction?.type==='number'||current.interaction?.type==='tokens'?[]:current.choices;
 const next=pathway[index+1]?`/student/practice?membership=${m.id}${lesson?`&lesson=${lesson.id}`:''}&item=${pathway[index+1].id}`:null;
 const lessonHref=lesson?`/student/lesson?membership=${m.id}&lesson=${lesson.id}`:undefined;
 return <Shell kind="student" p={p} membership={m}><Link href={lessonHref??`/student?membership=${m.id}`}>{lesson?'← Back to lesson':'← Money Map'}</Link><PracticePlayer key={`${current.id}-${retry??''}`} item={{...safe,choices} as PracticeItem} membership={m.id} event={event} index={index} total={pathway.length} next={next} lessonHref={lessonHref}/></Shell>;
}

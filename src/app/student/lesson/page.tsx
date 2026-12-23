import Link from 'next/link';
import {requireMembership} from '@/lib/auth/context';
import {preferences} from '@/lib/theme/preferences';
import {Shell} from '@/components/shell';
import items from '@/content/grade1-practice-v1.json';
import content from '@/content/grade1-lessons-v1.json';

export const dynamic='force-dynamic';
export default async function Lesson({searchParams}:{searchParams:Promise<{membership?:string;lesson?:string}>}){
 const query=await searchParams;const {client,user,m}=await requireMembership(query.membership,'student');const p=await preferences(client,user.id,m.tenant_id,'student');
 const eligibility=await client.rpc('practice_progress',{p_membership:m.id});if(eligibility.error)throw Error('Cannot load lesson eligibility');
 if(!eligibility.data?.length)return <Shell kind="student" p={p} membership={m}><h1>More adventures are coming!</h1><p>Ask your teacher to check your active Grade 1 enrollment.</p></Shell>;
 const lesson=content.lessons.find(x=>x.id===query.lesson);
 if(!lesson)return <Shell kind="student" p={p} membership={m}><h1>Lesson not found</h1><Link className="button" href={`/student?membership=${m.id}`}>Back to Money Map</Link></Shell>;
 const activities=lesson.activity_ids.map(id=>items.find(x=>x.id===id)).filter((x):x is typeof items[number]=>!!x);
 const first=activities[0];
 return <Shell kind="student" p={p} membership={m}>
  <Link href={`/student?membership=${m.id}`}>← Money Map</Link>
  <section className="lesson-hero panel"><p className="eyebrow">Grade 1 · Workbook pages {lesson.pages}</p><h1><span aria-hidden="true">{lesson.badge}</span> {lesson.title}</h1><p className="lead">{lesson.focus}</p><p>{lesson.launch}</p><Link className="button" href={`/student/practice?membership=${m.id}&lesson=${lesson.id}&item=${first.id}`}>Start an activity</Link></section>
  <section className="panel lesson-stage"><p className="eyebrow">1 · Learn</p><h2>What to remember</h2><ul>{lesson.teach.map(point=><li key={point}>{point}</li>)}</ul></section>
  <section className="panel lesson-stage"><p className="eyebrow">2 · Watch Numero model it</p><h2>{lesson.model.title}</h2><p>{lesson.model.text}</p></section>
  <section className="panel lesson-stage"><p className="eyebrow">3 · Try it</p><h2>Your workbook activities</h2><p>Choose an activity. Your answers are saved online, and you can return to this lesson whenever you like.</p><div className="lesson-activities">{activities.map((activity,index)=><Link className="list-card" key={activity.id} href={`/student/practice?membership=${m.id}&lesson=${lesson.id}&item=${activity.id}`}><span className="stop-number" aria-hidden="true">{index+1}</span><span><strong>{activity.title}</strong><small>Workbook page {activity.page}</small></span><span aria-hidden="true">Play →</span></Link>)}</div></section>
  <section className="panel lesson-stage"><p className="eyebrow">4 · Think about it</p><h2>Talk it out</h2><p>{lesson.reflection}</p><p className="fine">You can think, draw, or talk with a trusted adult. This reflection is not scored.</p><Link className="button secondary" href={`/student?membership=${m.id}`}>Back to Money Map</Link></section>
  <p className="fine">Workbook ideas are adapted for practice. Alignment labels are supplied by the workbook and have not been independently verified. Practice is not an academic mastery score.</p>
 </Shell>;
}

import Link from 'next/link';
import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {requireMembership} from '@/lib/auth/context';
import {preferences} from '@/lib/theme/preferences';
import {Shell} from '@/components/shell';
import {CreateAssignmentForm,StudentAssignmentForm,ReviewAssignmentForm} from '@/components/assignment-forms';
import {learningUrl,statusLabels,type AssignmentRow,type AssignmentDetail,type Learner,type PracticeEvidence} from '@/lib/learning/types';
import items from '../../../public/content/grade1-practice-v1.json';
export const dynamic='force-dynamic';
const library=items.map(({id,title,page,skill})=>({id,title,page,skill}));
function fail(label:string,error:{code?:string}){console.error(`[learning.${label}]`,{code:error.code});throw Error('Unable to load learning workspace');}
function dateLabel(value:string|null){return value??'No due date';}
function Status({status}:{status:AssignmentRow['status']}){return <span className="assignment-status">{statusLabels[status]}</span>}
export default async function Learning({searchParams}:{searchParams:Promise<{membership?:string;view?:string;student?:string;recipient?:string;offset?:string;notice?:string;q?:string}>}){
 const query=await searchParams;const {client,user,m}=await requireMembership(query.membership,'either');
 if(!['teacher','student','parent'].includes(m.role))redirect('/workspace');
 const teacher=m.role==='teacher',student=m.role==='student';const kind=student?'student':'adult';
 const p=await preferences(client,user.id,m.tenant_id,kind);
 const url=(params:Record<string,string|undefined>={})=>learningUrl(m.id,params);
 const selectedStudent=teacher&&z.uuid().safeParse(query.student).success?query.student:undefined;
 const recipient=z.uuid().safeParse(query.recipient).success?query.recipient:undefined;
 const offset=typeof query.offset==='string'&&/^\d{1,6}$/.test(query.offset)?Math.min(100000,Number(query.offset)):0;
 const view=recipient?'detail':teacher&&['create','library','students','review'].includes(query.view??'')?query.view:'list';
 let learners:Learner[]=[];let rows:AssignmentRow[]=[];let detail:AssignmentDetail|null=null;let practice:PracticeEvidence[]=[];
 if(teacher&&(view==='create'||view==='students')){
   const r=await client.rpc('teacher_roster_summary',{p_membership:m.id});if(r.error)fail('roster',r.error);learners=((r.data??[]) as Learner[]).filter(l=>l.grade===1);
   if(selectedStudent&&!learners.some(l=>l.student_membership_id===selectedStudent))redirect(url({view:'students'}));
 }
 if(view==='list'||view==='review'||(view==='students'&&selectedStudent)){
   const r=await client.rpc('learning_assignment_list',{p_membership:m.id,p_student:selectedStudent??null,p_offset:offset,p_pending:view==='review'});if(r.error)fail('list',r.error);rows=(r.data??[]) as AssignmentRow[];
 }
 if(view==='students'&&selectedStudent){const r=await client.rpc('teacher_learner_practice',{p_membership:m.id,p_student:selectedStudent});if(r.error)fail('practice',r.error);practice=(r.data??[]) as PracticeEvidence[];}
 if(recipient){const r=await client.rpc('learning_assignment_detail',{p_membership:m.id,p_recipient:recipient});if(r.error){if(r.error.code==='42501')redirect(url());fail('detail',r.error);}detail=r.data as AssignmentDetail;}
 const nav=teacher?[{name:'Assignments',href:url()},{name:'Create assignment',href:url({view:'create'})},{name:'My students',href:url({view:'students'})},{name:'Activity library',href:url({view:'library'})},{name:'Review work',href:url({view:'review'})}]:[{name:student?'My tasks':'Child assignments',href:url()}];
 const visibleRows=rows.slice(0,50);
 const filteredLearners=learners.filter(l=>l.learner_name.toLowerCase().includes(typeof query.q==='string'?query.q.toLowerCase().slice(0,120):''));
 return <Shell kind={kind} p={p} membership={m.id}><div className={teacher?'instruction-layout':'assignment-workspace'}>
 <aside className="instruction-nav" aria-label="Learning navigation"><p className="eyebrow">{teacher?'Teaching tools':student?'Your adventures':'Family learning'}</p><Link href={`/${kind}?membership=${m.id}`}>Overview</Link>{nav.map(n=><Link key={n.name} href={n.href}>{n.name}</Link>)}</aside>
 <div className="instruction-main"><p className="eyebrow">{teacher?'Teacher portal':student?'My learning tasks':'Family portal'} · Grade 1</p>
 {query.notice&&['created','submitted','reviewed'].includes(query.notice)&&<p role="status" className="notice">{query.notice==='created'?'Assignment saved.':query.notice==='submitted'?'Your work was saved and sent to your teacher.':'Review saved.'}</p>}
 {view==='create'&&<section className="panel"><h1>Create assignment</h1><p>Select activities from the current workbook practice library.</p>{learners.length?<CreateAssignmentForm membership={m.id} id={randomUUID()} learners={learners} items={library} student={selectedStudent}/>:<p>No eligible Grade 1 learners. Ask your administrator to check enrollments.</p>}</section>}
 {view==='library'&&<><h1>Activity library</h1><p>17 draft workbook exercises. Choose activities in the assignment builder.</p><div className="tiles">{library.map(i=><article key={i.id}><h3>{i.title}</h3><p>Workbook page {i.page}</p><p>{i.skill.replaceAll('-',' ')}</p></article>)}</div><Link className="button" href={url({view:'create'})}>Create an assignment</Link></>}
 {view==='students'&&<><h1>{selectedStudent?learners.find(l=>l.student_membership_id===selectedStudent)?.learner_name:'My students'}</h1>{selectedStudent?<><div className="actions"><Link className="button" href={url({view:'create',student:selectedStudent})}>Assign practice</Link><Link href={url({view:'students'})}>All students</Link></div><section className="panel"><h2>Recent practice responses</h2><p className="fine">Latest 50 responses, including assignment practice. These are not mastery scores.</p>{practice.length?<div className="table-scroll"><table><thead><tr><th>Activity</th><th>Answer</th><th>Result</th><th>Date (UTC)</th></tr></thead><tbody>{practice.map(e=><tr key={e.event_id}><td>{e.title}</td><td>{e.response}</td><td>{e.correct?'Correct':'Keep practicing'}</td><td>{e.created_at.slice(0,10)}</td></tr>)}</tbody></table></div>:<p>No responses yet.</p>}</section></>:<section className="panel"><form method="get" action="/learning"><input type="hidden" name="membership" value={m.id}/><input type="hidden" name="view" value="students"/><label>Find a learner<input name="q" defaultValue={query.q} maxLength={120}/></label><button>Search</button></form><div className="table-scroll"><table><thead><tr><th>Learner</th><th>Activities tried</th><th>Correct at least once</th><th>Action</th></tr></thead><tbody>{filteredLearners.map(l=><tr key={l.student_membership_id}><td><Link href={url({view:'students',student:l.student_membership_id})}>{l.learner_name}</Link></td><td>{l.activities}</td><td>{l.correct_activities}</td><td><Link href={url({view:'create',student:l.student_membership_id})}>Assign</Link></td></tr>)}</tbody></table></div>{!filteredLearners.length&&<p>No matching learners.</p>}</section>}</>}
 {(view==='list'||view==='review'||(view==='students'&&selectedStudent))&&<section className="panel"><h1>{view==='review'?'Review work':student?'My tasks':teacher?'Assignments':'Child assignments'}</h1>{teacher&&<Link className="button" href={url({view:'create',student:selectedStudent})}>+ Create assignment</Link>}{view==='review'&&<p>Submitted work awaits teacher review. Use next page to see older work.</p>}{visibleRows.length?<div className="assignment-list">{visibleRows.map(r=><article className="list-card" key={r.recipient_id}><div><h3>{r.title}</h3>{!student&&<p>{r.learner_name}</p>}<p className="fine">{r.item_count} activities · Due: {dateLabel(r.due_date)} · Round {r.round}</p><Status status={r.status}/></div><Link className="button secondary" href={url({recipient:r.recipient_id})}>{student&&['assigned','revision_requested'].includes(r.status)?'Start task':teacher&&r.status==='submitted'?'Review work':'View details'}</Link></article>)}</div>:<p>No {view==='review'?'submissions awaiting review on this page':'assignments here yet'}.</p>}<div className="actions">{offset>0&&<Link href={url({view:query.view,student:selectedStudent,offset:String(Math.max(0,offset-50))})}>Previous page</Link>}{rows.length>50&&<Link href={url({view:query.view,student:selectedStudent,offset:String(offset+50)})}>Next page</Link>}</div></section>}
 {detail&&<><section className="panel"><Link href={url()}>← Back to assignments</Link><h1>{detail.title}</h1>{!student&&<p>Learner: {detail.learner_name}</p>}<p>Due: {dateLabel(detail.due_date)} · Round {detail.round}</p><Status status={detail.status}/><p className="assignment-instructions">{detail.instructions||'Complete all activities.'}</p><ul>{detail.items.map(i=><li key={i.id}>{library.find(x=>x.id===i.id)?.title??i.id}</li>)}</ul></section>
 {detail.history.map(h=><section className="panel" key={h.round}><h2>Submission {h.round}</h2><p>{h.correct_count} of {detail.items.length} correct · {h.submitted_at.slice(0,10)} (UTC)</p>{teacher&&h.evidence&&<div className="table-scroll"><table><thead><tr><th>Activity</th><th>Student answer</th><th>Result</th></tr></thead><tbody>{h.evidence.map(e=><tr key={e.item_id}><td>{e.title}</td><td>{e.response}</td><td>{e.correct?'Correct':'Incorrect'}</td></tr>)}</tbody></table></div>}{h.decision&&<p>{statusLabels[h.decision]}</p>}{h.feedback&&<><h3>Teacher feedback</h3><p className="assignment-instructions">{h.feedback}</p>{teacher&&<p className="fine">{h.share_parent?'Shared with authorized parents':'Not shared with parents'}</p>}</>}</section>)}
 {student&&['assigned','revision_requested'].includes(detail.status)&&(()=>{const safeItems=detail.items.flatMap(i=>{const item=items.find(x=>x.id===i.id&&x.version===i.version);if(!item)return [];const {answer,...safe}=item;void answer;return [safe];});return safeItems.length===detail.items.length?<StudentAssignmentForm key={`${detail.recipient_id}:${detail.round}`} membership={m.id} detail={detail} items={safeItems}/>:<p className="notice">This activity version is unavailable. Ask your teacher.</p>;})()}
 {teacher&&detail.status==='submitted'&&<section className="panel"><ReviewAssignmentForm key={`${detail.recipient_id}:${detail.round}`} membership={m.id} detail={detail}/></section>}</>}
 <p className="fine">Synthetic accounts only. Online draft practice; no academic mastery or Change awards.</p>
 </div></div></Shell>;
}

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { context, preferred } from '@/lib/auth/context';
import { preferences } from '@/lib/theme/preferences';
import { Shell } from '@/components/shell';
import { parentMemberships, readSchool, schoolPage, schoolPageSize } from '@/lib/family/read.mjs';
import { learningUrl, statusLabels, type AssignmentRow, type AssignmentDetail, type Learner } from '@/lib/learning/types';
import './family.css';

export const dynamic = 'force-dynamic';
type Query = { membership?: string; recipient?: string; offset?: string };

export default async function Family({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const { client, user, memberships } = await context();
  const parents = parentMemberships(memberships) as typeof memberships;
  if (!parents.length) redirect(await preferred(memberships));
  const selected = parents.find(m => m.id === query.membership);
  const m = { ...(selected ?? parents[0]), multiple: memberships.some(item => item.role !== 'parent') };
  const p = await preferences(client, user.id, m.tenant_id, 'adult');
  const recipient = z.uuid().safeParse(query.recipient).data;
  if (query.recipient && (!selected || !recipient)) {
    return <Shell kind="adult" p={p} membership={m} family><h1>Assignment unavailable</h1><p>Return to your family dashboard to open work you currently have access to.</p><Link className="button" href="/family">My family</Link></Shell>;
  }
  if (recipient && selected) {
    const result = await client.rpc('learning_assignment_detail', { p_membership: selected.id, p_recipient: recipient });
    if (result.error && result.error.code !== '42501') throw Error('Could not load family assignment. Please retry.');
    const detail = result.error ? null : result.data as AssignmentDetail | null;
    return <Shell kind="adult" p={p} membership={m} family>
      <Link className="button secondary" href="/family">Back to my family</Link>
      {!detail ? <section className="panel"><h1>Assignment unavailable</h1><p>Your access or the learner’s enrollment may have changed. Contact the school if you still need access.</p></section> : <>
        <section className="panel"><p>{selected.organization} · {selected.tenants.name}</p><h1>{detail.title}</h1><h2>{detail.learner_name}</h2><p>{statusLabels[detail.status]} · Round {detail.round}</p><p>Due: {detail.due_date ?? 'No due date'}</p><p className="family-feedback">{detail.instructions}</p></section>
        {!detail.history.length && <section className="panel"><p>This assignment has not been submitted yet.</p></section>}
        {detail.history.map(round => <section className="panel" key={round.round}>
          <h2>Submission {round.round}</h2><p>{round.correct_count} of {detail.items.length} correct · {round.submitted_at.slice(0, 10)} (UTC)</p>
          {round.decision && <p>{statusLabels[round.decision]}</p>}
          <h3>Teacher feedback</h3><p className="family-feedback">{round.feedback || (round.decision ? 'No feedback has been shared with family for this submission.' : 'Awaiting teacher review.')}</p>
        </section>)}
      </>}
    </Shell>;
  }
  const page = schoolPage(parents, query.offset) as { offset: number; schools: typeof parents; more: boolean };
  // At most two schools (four RPCs) in flight, and eight schools per page.
  const schools = [];
  for (let i = 0; i < page.schools.length; i += 2) {
    schools.push(...await Promise.all(page.schools.slice(i, i + 2).map(async school => ({
      school, data: await readSchool(client, school),
    }))));
  }
  return <Shell kind="adult" p={p} membership={m} family>
    <h1>My family</h1><p>Your authorized children, progress and assignments across your schools.</p>
    <p className="fine">{parents.length} school membership{parents.length === 1 ? '' : 's'}. Each school approves child access separately. Practice counts are not mastery grades.</p>
    {schools.map(({ school, data }) => <section className="panel family-school" key={school.id} aria-labelledby={'school-' + school.id}>
      <h2 id={'school-' + school.id}>{school.organization}</h2><p>{school.tenants.name}</p>
      {!data.ok ? <p role="alert">We couldn’t load this school. Refresh to check current access. Other schools may still be available.</p> : <>
        {!data.children.length && <p>No child is currently linked to this school membership. Ask the school administrator to verify your guardian access.</p>}
        <div className="family-children">{(data.children as Learner[]).map(child => <article className="list-card" key={child.student_membership_id}>
          <h3>{child.learner_name}</h3><p>Grade {child.grade}</p><p>{child.activities} activities tried · {child.correct_activities} correct at least once</p>
        </article>)}</div>
        <h3>Child assignments</h3>
        {!data.assignments.length && data.children.length > 0 && <p>No assignments are available in this school workspace. Ask the teacher to check the assigned child and classroom if work is missing.</p>}
        {(data.assignments as AssignmentRow[]).slice(0, 5).map(assignment => <article className="list-card family-assignment" key={assignment.recipient_id}>
          <div><h4>{assignment.title}</h4><p>{assignment.learner_name} · {statusLabels[assignment.status]}</p><p>Due: {assignment.due_date ?? 'No due date'}</p></div>
          <Link className="button secondary" href={'/family?' + new URLSearchParams({ membership: school.id, recipient: assignment.recipient_id })}>View assignment and feedback</Link>
        </article>)}
        {data.assignments.length > 5 && <p>Showing the five most recent assignments.</p>}
        {data.children.length > 0 && <Link className="button secondary" href={learningUrl(school.id)}>View all assignments for this school</Link>}
      </>}
    </section>)}
    <nav className="actions" aria-label="Family school pages">
      {page.offset > 0 && <Link className="button secondary" href={'/family?offset=' + (page.offset - schoolPageSize)}>Previous schools</Link>}
      {page.more && <Link className="button secondary" href={'/family?offset=' + (page.offset + schoolPageSize)}>More schools</Link>}
    </nav>
    <p className="fine">This dashboard uses appearance settings for {m.organization}. Individual assignment pages use their school’s settings.</p>
  </Shell>;
}

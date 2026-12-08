import Link from 'next/link';
import {learningUrl} from '@/lib/learning/types';
import {requireMembership} from '@/lib/auth/context';
import {preferences} from '@/lib/theme/preferences';
import {Shell} from '@/components/shell';
import {Brand} from '@/components/brand';
import {familyActivities, familyTips, teacherQuickActions, teacherToolkit} from '@/lib/content/dashboard';

export const dynamic = 'force-dynamic';

type TeacherRow = {
  student_membership_id: string;
  learner_name: string;
  grade: number;
  activities: number;
  correct_activities: number;
  last_activity: string | null;
  recommended_next_step: string;
};

type SkillRow = {
  skill: string;
  learners_attempted: number;
  total_attempts: number;
  correct_attempts: number;
};

type ParentRow = {
  student_membership_id: string;
  learner_name: string;
  grade: number;
  activities: number;
  correct_activities: number;
  last_activity: string | null;
  learning_goal: string | null;
};

function roleTitle(role: string) {
  if (role === 'teacher') return 'Teacher workspace';
  if (role === 'parent') return 'Family workspace';
  return 'Professional workspace';
}

function recommendationClass(row: {activities: number; correct_activities: number}) {
  if (row.activities === 0) return 'status-pill status-pending';
  if (row.correct_activities >= 5) return 'status-pill status-good';
  return 'status-pill status-watch';
}

export default async function Adult({searchParams}: {searchParams: Promise<{membership?: string}>}) {
  const {membership} = await searchParams;
  const {client, user, m} = await requireMembership(membership, 'adult');
  const p = await preferences(client, user.id, m.tenant_id, 'adult');

  const teacher = m.role === 'teacher';
  const parent = m.role === 'parent';

  const teacherRosterResult = teacher ? await client.rpc('teacher_roster_summary', {p_membership: m.id}) : null;
  const teacherSkillResult = teacher ? await client.rpc('teacher_skill_summary', {p_membership: m.id}) : null;
  const parentRosterResult = parent ? await client.rpc('parent_child_summary', {p_membership: m.id}) : null;

  if (teacherRosterResult?.error) throw Error('Cannot load teacher roster');
  if (teacherSkillResult?.error) throw Error('Cannot load teacher skill summary');
  if (parentRosterResult?.error) throw Error('Cannot load parent progress');

  const roster = (teacherRosterResult?.data ?? []) as TeacherRow[];
  const skillSummary = (teacherSkillResult?.data ?? []) as SkillRow[];
  const familyRoster = (parentRosterResult?.data ?? []) as ParentRow[];

  return (
    <Shell kind="adult" p={p} membership={m.id}>
      <div className="section-banner branded-panel">
        <div>
          <p className="eyebrow">{m.role.replaceAll('_', ' ')}</p>
          <h1>{m.tenants?.name ?? 'Your organization'}</h1>
          <p className="lead">{roleTitle(m.role)}</p>
        </div>
        <Brand mascot width={250} height={200} className="workspace-mascot" />
      </div>

      {['platform_admin','district_admin','school_admin'].includes(m.role)&&<section className="panel"><h2>Administrative management</h2><p>Manage authorized organizations, memberships and guardian access. Multi-factor authentication is required.</p><Link className="button" href={`/admin?membership=${m.id}`}>Open administration</Link></section>}
      {(teacher || parent) && <section className="panel"><h2>{teacher?'Teaching tools':'Your children’s assignments'}</h2><div className="actions">{teacher?<><Link className="button" href={learningUrl(m.id,{view:'create'})}>+ Create assignment</Link><Link className="button secondary" href={learningUrl(m.id,{view:'students'})}>My students</Link><Link className="button secondary" href={learningUrl(m.id)}>Assignments</Link><Link className="button secondary" href={learningUrl(m.id,{view:'review'})}>Review work</Link><Link className="button secondary" href={learningUrl(m.id,{view:'library'})}>Activity library</Link></>:<Link className="button" href={learningUrl(m.id)}>View child assignments and feedback</Link>}</div></section>}
      {teacher && (
        <>
          <div className="tiles">
            <article>
              <h2>Classroom snapshot</h2>
              <p>
                <strong>{roster.length}</strong> learners in your current scope
              </p>
            </article>
            <article>
              <h2>Practice participation</h2>
              <p>
                <strong>{roster.filter((row) => row.activities > 0).length}</strong> learners have attempted at
                least one activity.
              </p>
            </article>
            <article>
              <h2>Suggested teaching focus</h2>
              <p>Focus first on coin counting, needs vs wants and simple price comparison conversations.</p>
            </article>
          </div>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Class roster</h2>
                <p>Readable learner names now replace raw membership UUIDs.</p>
              </div>
            </div>
            {roster.length ? (
              <div className="table-scroll" role="region" aria-label="Class roster" tabIndex={0}>
                <table className="responsive-table" role="table">
                  <thead role="rowgroup">
                    <tr role="row">
                      <th scope="col" role="columnheader">Learner</th>
                      <th scope="col" role="columnheader">Grade</th>
                      <th scope="col" role="columnheader">Activities tried</th>
                      <th scope="col" role="columnheader">Correct at least once</th>
                      <th scope="col" role="columnheader">Recommended next step</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {roster.map((row) => (
                      <tr role="row" key={row.student_membership_id}>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Learner</span><div className="cell-value">
                          <strong><Link href={learningUrl(m.id,{view:'students',student:row.student_membership_id})}>{row.learner_name}</Link></strong>
                        </div></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Grade</span><div className="cell-value">{row.grade}</div></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Activities tried</span><div className="cell-value">{row.activities}</div></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Correct at least once</span><div className="cell-value">{row.correct_activities}</div></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Recommended next step</span><div className="cell-value">
                          <span className={recommendationClass(row)}>{row.recommended_next_step}</span>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No authorized learners.</p>
            )}
          </section>

          <div className="tiles two-up">
            <section className="panel">
              <h2>Skill activity summary</h2>
              {skillSummary.length ? (
                <div className="table-scroll" role="region" aria-label="Skill activity summary" tabIndex={0}>
                  <table className="responsive-table" role="table">
                    <thead role="rowgroup">
                      <tr role="row">
                        <th scope="col" role="columnheader">Skill</th>
                        <th scope="col" role="columnheader">Learners attempted</th>
                        <th scope="col" role="columnheader">Total attempts</th>
                        <th scope="col" role="columnheader">Correct attempts</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      {skillSummary.map((row) => (
                        <tr role="row" key={row.skill}>
                          <td role="cell"><span className="cell-label" aria-hidden="true">Skill</span><div className="cell-value">{row.skill}</div></td>
                          <td role="cell"><span className="cell-label" aria-hidden="true">Learners attempted</span><div className="cell-value">{row.learners_attempted}</div></td>
                          <td role="cell"><span className="cell-label" aria-hidden="true">Total attempts</span><div className="cell-value">{row.total_attempts}</div></td>
                          <td role="cell"><span className="cell-label" aria-hidden="true">Correct attempts</span><div className="cell-value">{row.correct_attempts}</div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Skill-level summaries will appear after students complete more activities.</p>
              )}
            </section>

            <section className="panel">
              <h2>Quick teaching moves</h2>
              <div className="stack-list">
                {teacherQuickActions.map((item) => (
                  <article key={item.title} className="list-card">
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    {item.title==='Assign digital practice'?<Link href={learningUrl(m.id,{view:'library'})}>Open practice library</Link>:<p className="fine">Suggested teaching idea</p>}
                  </article>
                ))}
              </div>
            </section>
          </div>

          <section className="panel">
            <h2>Workbook-connected mini-lessons</h2>
            <div className="tiles">
              {teacherToolkit.map((item) => (
                <article key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.note}</p>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      {parent && (
        <>
          <div className="tiles">
            <article>
              <h2>Linked learners</h2>
              <p>
                <strong>{familyRoster.length}</strong> authorized child account{familyRoster.length === 1 ? '' : 's'}
              </p>
            </article>
            <article>
              <h2>Family focus</h2>
              <p>Talk through savings, needs vs wants and simple price choices together.</p>
            </article>
            <article>
              <h2>Practice reminder</h2>
              <p>Celebrate effort. Practice counts reflect exploration and retries, not final mastery.</p>
            </article>
          </div>

          <section className="panel">
            <h2>Your children’s learning progress</h2>
            {familyRoster.length ? (
              <div className="table-scroll" role="region" aria-label="Child learning progress" tabIndex={0}>
                <table className="responsive-table" role="table">
                  <thead role="rowgroup">
                    <tr role="row">
                      <th scope="col" role="columnheader">Learner</th>
                      <th scope="col" role="columnheader">Grade</th>
                      <th scope="col" role="columnheader">Activities tried</th>
                      <th scope="col" role="columnheader">Correct at least once</th>
                      <th scope="col" role="columnheader">Learning goal</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {familyRoster.map((row) => (
                      <tr role="row" key={row.student_membership_id}>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Learner</span><div className="cell-value">
                          <strong>{row.learner_name}</strong>
                        </div></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Grade</span><div className="cell-value">{row.grade}</div></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Activities tried</span><div className="cell-value">{row.activities}</div></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Correct at least once</span><div className="cell-value">{row.correct_activities}</div></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Learning goal</span><div className="cell-value">{row.learning_goal ?? 'Keep practicing one small step at a time.'}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No authorized linked learners.</p>
            )}
          </section>

          <div className="tiles two-up">
            <section className="panel">
              <h2>This week’s family activities</h2>
              <div className="stack-list">
                {familyActivities.map((item) => (
                  <article key={item.title} className="list-card">
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <p className="fine">{item.time}</p>
                  </article>
                ))}
              </div>
            </section>
            <section className="panel">
              <h2>Parent guidance</h2>
              <ul className="bullet-list">
                {familyTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}

      {!teacher && !parent && !['platform_admin','district_admin','school_admin'].includes(m.role) && (
        <p className="notice">This role is recognized, but a specialized v0.2 dashboard has not been enabled yet.</p>
      )}

      <p className="notice">
        V0.3 adds online Grade 1 assignments, submission review and feedback. Reports, messaging and full intervention workflows remain planned.
      </p>
    </Shell>
  );
}

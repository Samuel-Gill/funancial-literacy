import { cookies } from 'next/headers';
import { mailMessages } from '@/lib/admin/mail.mjs';
import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/context';
import { preferences } from '@/lib/theme/preferences';
import { Shell } from '@/components/shell';
import { UserDirectory, RosterForm, Status } from '@/components/admin-forms';
import { AdminForm, Picker, Grade, AssignmentFields, Email, GuardianFields } from '@/components/admin-fields';
import { AdminMfa } from '@/components/admin-mfa';
import { AdminLayout } from '@/components/admin-nav';
import { configuration } from '@/lib/admin/provision';
import { directory, type Caller } from '@/lib/admin/directory';
import { adminUrl, roleNames, titles, pageSize, type Person, type Audit } from '@/lib/admin/types';
import './console.css';

export const dynamic = 'force-dynamic';
type View = keyof typeof titles;
type Page = { c: Caller; view: View; offset: number; target?: string };
const descriptions: Record<View, string> = {
  overview: 'Memberships and activity across your assigned organizations.',
  schools: 'View your schools and their classroom groups.',
  classes: 'Organize teaching and enrollment by school.',
  users: 'Choose a name to edit the profile, manage access or send a recovery code.',
  students: 'Check grade placement, academic term and classroom assignments.',
  guardians: 'Verify family relationships before sharing student records.',
  imports: 'Preview an existing roster before granting access.',
  audit: 'Review changes made in your authorized scope. Times are UTC.',
  requests: 'Review your own requests before retrying interrupted account setup.',
  create: 'Set up an identity and its first membership. The mailbox owner sets the password.',
  detail: 'Changes apply to this membership and its enrollment.',
};

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    membership?: string;
    view?: string;
    offset?: string;
    target?: string;
    notice?: string;
  }>;
}) {
  const q = await searchParams;
  const c = await requireAdmin(q.membership, true);
  const { client, m, user } = c;
  const p = await preferences(client, user.id, m.tenant_id, 'adult');
  if (!m.verified && !m.relaxed_until)
    return (
      <Shell kind="adult" p={p} membership={m}>
        <AdminMfa />
      </Shell>
    );
  const platform = m.role === 'platform_admin';
  const view: View = platform
    ? q.view === 'requests'
      ? 'requests'
      : 'create'
    : typeof q.view === 'string' && Object.hasOwn(titles, q.view)
      ? (q.view as View)
      : 'overview';
  const offset =
    typeof q.offset === 'string' && /^\d{1,6}$/.test(q.offset) ? Math.min(100000, Number(q.offset)) : 0;
  const target = z.uuid().safeParse(q.target).data;
  const [receipt, actor, recipient, outcome, operation] =
    (await cookies()).get('fl-code-request')?.value.split(':') ?? [];
  const mail =
    target &&
    q.notice &&
    q.notice === receipt &&
    actor === m.id &&
    recipient === target &&
    view === (platform ? 'requests' : 'detail') &&
    Object.hasOwn(mailMessages, outcome)
      ? (outcome as keyof typeof mailMessages)
      : undefined;
  const title = platform && view === 'create' ? 'New district' : titles[view];
  return (
    <Shell kind="adult" p={p} membership={m}>
      <AdminLayout membership={m.id} platform={platform} view={view}>
        <nav aria-label="Breadcrumb" className="crumbs">
          <Link href={adminUrl(m.id)}>Administration</Link>
          {view === 'detail' && <Link href={adminUrl(m.id, 'users')}>Users</Link>}
          <span aria-current="page">{title}</span>
        </nav>
        <div className="console-title">
          <div>
            <h1>{title}</h1>
            <p>{descriptions[view]}</p>
          </div>
          {['overview', 'users', 'students'].includes(view) && (
            <Link className="button" href={adminUrl(m.id, 'create')}>
              + Create user
            </Link>
          )}
        </div>
        {!m.relaxed_until && <p className="console-note">Synthetic staging only · MFA verified</p>}
        {q.notice === 'saved' && (
          <p role="status" className="notice">
            Changes saved.
          </p>
        )}
        {mail && (
          <p role={mail === 'accepted' ? 'status' : 'alert'} className="notice">
            {operation !== 'mail' && 'Membership exists. '}
            {mailMessages[mail]}
          </p>
        )}
        <Content
          key={m.id + view + target + String(offset)}
          c={c}
          view={view}
          offset={offset}
          target={target}
        />
      </AdminLayout>
    </Shell>
  );
}
function NextPages({ page, more }: { page: Page; more: boolean }) {
  const { c, view, target, offset } = page;
  const link = (n: number) => adminUrl(c.m.id, view, { offset: String(n), ...(target ? { target } : {}) });
  return (
    <nav className="actions" aria-label="Page navigation">
      {offset > 0 && (
        <Link className="button secondary" href={link(Math.max(0, offset - pageSize))}>
          Previous page
        </Link>
      )}
      {more && (
        <Link className="button secondary" href={link(offset + pageSize)}>
          Next page
        </Link>
      )}
    </nav>
  );
}
async function Content(page: Page) {
  const { c, view, offset, target } = page;
  const membership = c.m.id,
    district = c.m.role === 'district_admin',
    platform = c.m.role === 'platform_admin';
  if (view === 'overview') {
    const [metrics, events] = await Promise.all([directory(c, 'overview'), directory(c, 'audit')]);
    const cards = [
      ['Active memberships', metrics.active, 'users'],
      ['Students', metrics.students, 'students'],
      ['Teachers', metrics.teachers, 'users'],
      ['Schools', metrics.schools, 'schools'],
      ['Classrooms', metrics.classes, 'classes'],
    ] as const;
    return (
      <>
        <div className="metric-strip">
          {cards.map(([label, count, to]) => (
            <Link key={label} href={adminUrl(membership, to)}>
              <span>{label}</span>
              <strong>{count}</strong>
            </Link>
          ))}
        </div>
        <section className="panel">
          <h2>Manage access</h2>
          <div className="quick-links">
            {[
              ['users', 'Find a user', 'Edit a profile or send a code'],
              ['students', 'Correct an enrollment', 'Review grades and classrooms'],
              ['guardians', 'Connect a family', 'Authorize or revoke access'],
            ].map(([to, label, caption]) => (
              <Link href={adminUrl(membership, to)} key={to}>
                <strong>
                  {label} <span aria-hidden="true">→</span>
                </strong>
                <small>{caption}</small>
              </Link>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="section-line">
            <h2>Recent changes</h2>
            <Link href={adminUrl(membership, 'audit')}>View audit activity</Link>
          </div>
          <History rows={events.slice(0, 6)} />
        </section>
      </>
    );
  }
  if (view === 'create') {
    const config = configuration();
    if (!config.configured)
      return (
        <section className="panel">
          <h2>Account creation is unavailable</h2>
          <p>
            The deployment operator must configure the server’s Supabase secret key. Existing membership tools
            remain available.
          </p>
        </section>
      );
    return (
      <section className="panel">
        <h2>{platform ? 'District and first administrator' : 'Account details'}</h2>
        {!platform && !config.students && (
          <p className="notice">
            Student creation requires a synthetic staging project and test mailbox domain. Adult invitations
            are available.
          </p>
        )}
        <AdminForm
          membership={membership}
          operation="create"
          label={platform ? 'Create district' : 'Create account'}
          confirmation="I verified the identity, role and any guardian authorization."
          hint="Grant this membership and send a one-time activation code to the account mailbox?"
        >
          <input type="hidden" name="id" value={randomUUID()} />
          <div className="field-grid">
            {platform && (
              <>
                <input type="hidden" name="role" value="district_admin" />
                <label>
                  District name
                  <input name="district" required maxLength={150} />
                </label>
              </>
            )}
            <label>
              Display name
              <input name="name" required maxLength={120} />
            </label>
            {platform ? (
              <Email />
            ) : (
              <AssignmentFields membership={membership} district={district} allowStudent={config.students} />
            )}
          </div>
        </AdminForm>
        <p className="fine">
          {platform
            ? 'This creates a new district and its first administrator. Contact the operator for changes to an existing district.'
            : 'For an existing account, open its profile to grant another authorized role.'}{' '}
          Check{' '}
          <Link href={adminUrl(membership, 'requests')}>account requests</Link> if setup is interrupted.
        </p>
      </section>
    );
  }
  if (view === 'users' || view === 'students')
    return (
      <section className="panel">
        <UserDirectory
          membership={membership}
          district={district}
          students={view === 'students'}
          initial={await directory(c, 'users', view === 'students' ? { role: 'student' } : {})}
        />
      </section>
    );
  if (view === 'imports')
    return (
      <section className="panel">
        <RosterForm membership={membership} id={randomUUID()} />
      </section>
    );
  if (view === 'schools' || view === 'classes') {
    const schools = view === 'schools',
      kind = schools ? 'school' : 'class';
    const list = await directory(c, 'organizations', { kind, offset });
    return (
      <>
        {(!schools || district) && (
          <section className="panel">
            <h2>{schools ? 'Add school' : 'Add classroom'}</h2>
            <AdminForm
              membership={membership}
              operation="organization"
              label={schools ? 'Create school' : 'Create classroom'}
            >
              <input type="hidden" name="id" value={randomUUID()} />
              <input type="hidden" name="kind" value={kind} />
              <div className="field-grid">
                <Picker
                  name="parent"
                  membership={membership}
                  type={schools ? 'district' : 'school'}
                  label={schools ? 'District' : 'School'}
                />
                <label>
                  {schools ? 'School name' : 'Classroom name'}
                  <input name="name" required maxLength={150} />
                </label>
              </div>
            </AdminForm>
          </section>
        )}
        <section className="panel">
          <h2>{titles[view]} in this workspace</h2>
          {!list.length ? (
            <p>No records on this page.</p>
          ) : (
            <div className="table-scroll" role="region" aria-label="Schools and classrooms" tabIndex={0}>
              <table className="responsive-table" role="table">
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col" role="columnheader">
                      Name
                    </th>
                    <th scope="col" role="columnheader">
                      Part of
                    </th>
                    <th scope="col" role="columnheader">
                      Advanced
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {list.slice(0, pageSize).map((o) => (
                    <tr role="row" key={o.id}>
                      <td role="cell">
                        <span className="cell-label" aria-hidden="true">
                          Name
                        </span>
                        <div className="cell-value">{o.name}</div>
                      </td>
                      <td role="cell">
                        <span className="cell-label" aria-hidden="true">
                          Part of
                        </span>
                        <div className="cell-value">{o.parent_name ?? 'Assigned school'}</div>
                      </td>
                      <td role="cell">
                        <span className="cell-label" aria-hidden="true">
                          Advanced
                        </span>
                        <div className="cell-value">
                          <details>
                            <summary>CSV identifier</summary>
                            <code>{o.id}</code>
                          </details>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <NextPages page={page} more={list.length > pageSize} />
        </section>
      </>
    );
  }
  if (view === 'detail') {
    const x = target ? (await directory(c, 'users', { target }))[0] : undefined;
    if (!x)
      return (
        <p role="alert">
          This membership is unavailable. <Link href={adminUrl(membership, 'users')}>Return to users</Link>
        </p>
      );
    return <Profile page={page} x={x} />;
  }
  if (view === 'guardians') {
    const links = await directory(c, 'guardians', { offset, ...(target ? { target } : {}) });
    return (
      <>
        <section className="panel">
          <h2>New authorization</h2>
          <AdminForm
            membership={membership}
            operation="guardian"
            label="Authorize guardian"
            confirmation="I verified this relationship and have school approval to share records."
          >
            <input type="hidden" name="authorized" value="true" />
            <GuardianFields membership={membership} />
          </AdminForm>
        </section>
        <section className="panel">
          <div className="section-line">
            <h2>{target ? 'Selected user’s relationships' : 'Family relationships'}</h2>
            {target && <Link href={adminUrl(membership, 'guardians')}>Show all</Link>}
          </div>
          {links.length ? (
            <div className="table-scroll" role="region" aria-label="Guardian access" tabIndex={0}>
              <table className="responsive-table" role="table">
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col" role="columnheader">
                      Guardian
                    </th>
                    <th scope="col" role="columnheader">
                      Student
                    </th>
                    <th scope="col" role="columnheader">
                      Status
                    </th>
                    <th scope="col" role="columnheader">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {links.slice(0, pageSize).map((g) => (
                    <tr role="row" key={g.guardian_membership_id + g.student_membership_id}>
                      <td role="cell">
                        <span className="cell-label" aria-hidden="true">
                          Guardian
                        </span>
                        <div className="cell-value">
                          {g.guardian}
                          <small>{g.school_name}</small>
                        </div>
                      </td>
                      <td role="cell">
                        <span className="cell-label" aria-hidden="true">
                          Student
                        </span>
                        <div className="cell-value">
                          {g.student}
                          <small>{g.organization_name}</small>
                        </div>
                      </td>
                      <td role="cell">
                        <span className="cell-label" aria-hidden="true">
                          Status
                        </span>
                        <div className="cell-value">{g.authorized ? 'Authorized' : 'Revoked'}</div>
                      </td>
                      <td role="cell">
                        <span className="cell-label" aria-hidden="true">
                          Action
                        </span>
                        <div className="cell-value">
                          {g.authorized && (
                            <AdminForm
                              membership={membership}
                              operation="guardian"
                              label="Revoke"
                              confirmation="Confirm revocation"
                              hint={'Stop sharing ' + g.student + '’s records with ' + g.guardian + '?'}
                            >
                              <input type="hidden" name="authorized" value="false" />
                              <input type="hidden" name="guardian" value={g.guardian_membership_id} />
                              <input type="hidden" name="student" value={g.student_membership_id} />
                            </AdminForm>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No relationships found.</p>
          )}
          <NextPages page={page} more={links.length > pageSize} />
        </section>
      </>
    );
  }
  if (view === 'requests') {
    const rows = await directory(c, 'requests', { offset });
    return (
      <section className="panel">
        <h2>{platform ? 'District requests' : 'Unfinished setup'}</h2>
        <p>
          Resume a request within 24 hours if account creation succeeded but the membership was interrupted. A
          conflicting address or a missing identity requires operator review. If a membership already exists,
          check the mailbox first. To retry, use Send account code{' '}
          {platform ? 'on the original request' : 'in Users under Account access'}.
        </p>
        {!rows.length && <p>No outstanding requests.</p>}
        {rows.slice(0, pageSize).map((r) => (
          <article className="section-line" key={r.id}>
            <div>
              <strong>
                {r.payload.name} · {roleNames[r.payload.role]}
              </strong>
              <small>
                {r.payload.district} {when(r.created_at)} UTC
              </small>
            </div>
            {r.target ? (
              <Mail membership={membership} target={r.target} />
            ) : r.expired ? (
              <span>Expired · operator review required</span>
            ) : (
              <AdminForm
                membership={membership}
                operation="resume"
                label="Resume setup"
                confirmation="I reviewed the original request."
              >
                <input type="hidden" name="id" value={r.id} />
              </AdminForm>
            )}
          </article>
        ))}
        <NextPages page={page} more={rows.length > pageSize} />
      </section>
    );
  }
  const rows = await directory(c, 'audit', { offset, ...(target ? { target } : {}) });
  return (
    <section className="panel">
      <History rows={rows.slice(0, pageSize)} />
      <NextPages page={page} more={rows.length > pageSize} />
    </section>
  );
}

function Mail({ membership, target }: { membership: string; target: string }) {
  return (
    <AdminForm
      membership={membership}
      operation="mail"
      label="Send account code"
      confirmation="I verified the account owner’s request."
      hint="Request a new code for the existing mailbox? Check for a previous message first. Use only the newest code."
    >
      <input type="hidden" name="target" value={target} />
    </AdminForm>
  );
}
function when(date: string) {
  return new Date(date).toISOString().slice(0, 16).replace('T', ' ');
}
function History({ rows }: { rows: Audit[] }) {
  if (!rows.length) return <p>No changes recorded in this view yet.</p>;
  return (
    <ol className="timeline">
      {rows.map((event) => (
        <li key={event.id}>
          <div>
            <strong>{event.subject}</strong> · {event.action.replace('admin.', '').replaceAll('.', ' ')}
            <small>{event.actor}</small>
            {event.previous_values && event.new_values && (
              <details>
                <summary>Review changes</summary>
                <p>Reason given — {event.reason}</p>
                {[event.previous_values, event.new_values].map((s, i) => (
                  <p key={i}>
                    <strong>{i ? 'After' : 'Before'}</strong>{' '}
                    {[s.name, s.class, s.grade ? 'Grade ' + s.grade : '', s.term].filter(Boolean).join(' · ')}
                  </p>
                ))}
              </details>
            )}
          </div>
          <time dateTime={event.created_at}>{when(event.created_at)} UTC</time>
        </li>
      ))}
    </ol>
  );
}
async function Profile({ page, x }: { page: Page; x: Person }) {
  const { c, offset } = page;
  const membership = c.m.id,
    student = x.role === 'student';
  const [history, familyLinks, matching] = await Promise.all([
    directory(c, 'audit', { target: x.id, offset }),
    x.role === 'parent' ? directory(c, 'guardians', { target: x.id }) : Promise.resolve([]),
    x.role === 'parent' && x.email ? directory(c, 'users', { q: x.email }) : Promise.resolve([]),
  ]);
  // Display only rows already authorized by the existing directory RPC.
  // An email match is a navigation aid, never permission to grant or link an identity.
  const visibleMemberships = matching.slice(0, pageSize).filter(row => row.email?.toLowerCase() === x.email?.toLowerCase());
  const version = (
    <>
      <input type="hidden" name="target" value={x.id} />
      <input type="hidden" name="revision" value={x.revision} />
    </>
  );
  const reason = (
    <label>
      Reason for change
      <input
        name="reason"
        minLength={3}
        maxLength={200}
        required
        placeholder="Brief reason without sensitive details"
      />
    </label>
  );
  return (
    <div key={x.revision}>
      <section className="panel">
        <div className="section-line">
          <h2>{x.display_name}</h2>
          <Status person={x} />
        </div>
        <p>{x.email}</p>
        <dl className="facts">
          {Object.entries({
            Role: roleNames[x.role],
            School: x.school_name,
            ...(['teacher', 'student'].includes(x.role) ? { Classroom: x.organization_name } : {}),
            ...(student
              ? {
                  Enrollment: x.enrollment_id ? 'Active' : 'Needs review',
                  Grade: x.grade ?? '—',
                  Term: x.term ?? '—',
                }
              : {}),
          }).map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {student && x.grade !== 1 && (
          <p className="notice">
            Only Grade 1 currently has activities. Correct an accidental placement below. Grade progression
            requires school review.
          </p>
        )}
        <details>
          <summary>Technical identifiers</summary>Membership <code>{x.id}</code>
          {x.enrollment_id && (
            <p>
              Enrollment <code>{x.enrollment_id}</code>
            </p>
          )}
        </details>
      </section>
      {x.role === 'parent' && <section className="panel">
        <h2>School memberships and linked children</h2>
        <p>This profile belongs to {x.school_name}. Granting another membership adds access; it does not move or remove this membership.</p>
        <h3>Visible memberships for this email</h3>
        <p className="fine">Only memberships within your administrative scope are shown. Each school approves guardian links separately.</p>
        {!visibleMemberships.length && <p>No matching memberships were returned on this directory page.</p>}
        <ul>{visibleMemberships.map(row => <li key={row.id}><Link href={adminUrl(membership, 'detail', { target: row.id })}>{row.school_name || row.organization_name} · {roleNames[row.role] || row.role} · {row.active ? 'Active' : 'Inactive'}</Link></li>)}</ul>
        {matching.length > pageSize && <p>More matches exist. Search this email in Users to review the remaining results.</p>}
        <h3>Children linked to this school membership</h3>
        {!familyLinks.length && <p>No guardian relationships have been recorded for this membership.</p>}
        <ul>{familyLinks.slice(0, pageSize).map(link => <li key={link.student_membership_id}><Link href={adminUrl(membership, 'detail', { target: link.student_membership_id })}>{link.student}</Link> · {link.organization_name} · {link.authorized ? 'Authorized' : 'Revoked'}</li>)}</ul>
        {familyLinks.length > pageSize && <p>Showing the first 25 relationships. Open the full list for more.</p>}
        <Link className="button secondary" href={adminUrl(membership, 'guardians', { target: x.id })}>Manage all guardian relationships</Link>
      </section>}
      {x.self ? (
        <p className="notice">Another authorized administrator must manage your memberships.</p>
      ) : (
        <>
          {(!student || x.enrollment_id) && (
            <section className="panel">
              <h2>{student ? 'Correct student enrollment' : 'Edit profile'}</h2>
              {student && x.grade === 1 && (
                <p className="fine">
                  Complete open assignments before leaving Grade 1. Reviewed work is preserved and hidden
                  while the grade differs.
                </p>
              )}
              <AdminForm
                membership={membership}
                operation="edit"
                label="Save corrections"
                confirmation="I verified these corrections against the school record."
                hint="Update this profile in place? The account, learning evidence and guardian links will be preserved."
              >
                {version}
                <div className="field-grid">
                  <label>
                    Display name
                    <input name="name" required maxLength={120} defaultValue={x.display_name} />
                  </label>
                  {student && (
                    <>
                      <Grade value={x.grade} />
                      <label>
                        Academic term
                        <input required name="term" maxLength={80} defaultValue={x.term ?? ''} />
                      </label>
                      <input type="hidden" name="organization" value={x.organization_id} />
                    </>
                  )}
                  {reason}
                </div>
              </AdminForm>
            </section>
          )}
          {student && x.enrollment_id && x.active && (
            <details className="panel">
              <summary>Move to another classroom</summary>
              <p>
                Stay in {x.school_name}. Finish open assignments first. Original teachers lose roster access.
                Reviewed work stays with its original class and is hidden after the move. The new teacher sees
                practice history. Guardian links stay in place.
              </p>
              <AdminForm
                membership={membership}
                operation="move"
                label="Move student"
                confirmation="I have school authorization for this transfer."
              >
                {version}
                <input type="hidden" name="name" value={x.display_name} />
                <input type="hidden" name="grade" value={x.grade ?? ''} />
                <input type="hidden" name="term" value={x.term ?? ''} />
                <div className="field-grid">
                  <Picker
                    type="class"
                    name="organization"
                    label="New classroom"
                    membership={membership}
                    school={x.school_id}
                    omit={x.organization_id}
                  />
                  {reason}
                </div>
              </AdminForm>
            </details>
          )}
          {!student && x.active && x.confirmed && (
            <details className="panel">
              <summary>Add a role or classroom</summary>
              <p>Grant a separate workspace to this adult. Their existing access stays in place.</p>
              <AdminForm
                membership={membership}
                operation="role"
                label="Grant membership"
                confirmation="I verified the identity and additional permissions."
              >
                {version}
                <div className="field-grid">
                  <AssignmentFields membership={membership} district={c.m.role === 'district_admin'} adding />
                </div>
              </AdminForm>
            </details>
          )}
          <section className="panel">
            <h2>Account access</h2>
            {(student || x.role === 'parent') && (
              <Link className="record-link" href={adminUrl(membership, 'guardians', { target: x.id })}>
                Manage guardian relationships
              </Link>
            )}
            {x.active &&
              (x.central_recovery ? (
                <p>Use central recovery for shared accounts.</p>
              ) : (
                <Mail membership={membership} target={x.id} />
              ))}
            <p>
              Deactivation stops this membership and revokes its guardian links. Reactivation requires
              separate approval of each link.
            </p>
            <AdminForm
              membership={membership}
              operation="active"
              label={x.active ? 'Deactivate' : 'Reactivate'}
              confirmation={x.active ? 'Confirm deactivation' : 'Confirm reactivation'}
              secondary
              hint={
                x.active
                  ? 'Revoke this membership and any linked guardian access for ' + x.display_name + '?'
                  : 'Restore only this membership for ' + x.display_name + '?'
              }
            >
              {version}
              <input type="hidden" name="active" value={String(!x.active)} />
            </AdminForm>
          </section>
        </>
      )}
      <section className="panel">
        <h2>Account history</h2>
        <History rows={history.slice(0, pageSize)} />
        <NextPages page={page} more={history.length > pageSize} />
      </section>
    </div>
  );
}

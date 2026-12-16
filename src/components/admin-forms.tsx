'use client';
import Link from 'next/link';
import { useState, useTransition, type FormEvent } from 'react';
import { adminUrl, pageSize, roleNames, type AdminState, type Person, type Filters } from '@/lib/admin/types';
import { findMembers } from '@/app/admin/actions';
import { AdminForm, Picker, Grade } from './admin-fields';

export function UserDirectory({
  membership,
  district,
  initial,
  students,
}: {
  membership: string;
  district: boolean;
  initial: Person[];
  students: boolean;
}) {
  const [rows, setRows] = useState(initial);
  const [school, setSchool] = useState('');
  const [query, setQuery] = useState<Filters>(students ? { role: 'student' } : {});
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const offset = query.offset ?? 0;
  function load(input: Filters) {
    setFailed(false);
    start(async () => {
      try {
        const result = await findMembers(membership, input);
        setRows(result);
        setQuery(input);
      } catch {
        setFailed(true);
      }
    });
  }
  function filter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const val = (name: string) => String(data.get(name) ?? '') || undefined;
    load({
      q: val('q'),
      school: val('school'),
      class: val('class'),
      role: students ? 'student' : val('role'),
      grade: Number(val('grade')) || undefined,
      active: val('status') ? val('status') === 'active' : undefined,
    });
  }
  return (
    <>
      <form method="post" className="directory-search" onSubmit={filter}>
        <div className="search-line">
          <label>
            Search by name or email
            <input name="q" type="search" placeholder="Name or login email" maxLength={254} />
          </label>
          <button disabled={pending}>{pending ? 'Searching…' : 'Search'}</button>
        </div>
        <details>
          <summary>Filter memberships</summary>
          <div className="field-grid">
            {!students && (
              <label>
                Role
                <select name="role">
                  <option value="">All roles</option>
                  {['teacher', 'parent', 'student', ...(district ? ['school_admin'] : [])].map((id) => (
                    <option key={id} value={id}>
                      {roleNames[id]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Status
              <select name="status">
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            <Grade optional />
            <Picker
              type="school"
              name="school"
              membership={membership}
              label="School"
              optional
              onChange={setSchool}
            />
            <Picker
              type="class"
              name="class"
              membership={membership}
              label="Classroom"
              optional
              school={school || undefined}
              key={school}
            />
          </div>
          <div className="actions">
            <button disabled={pending}>Apply filters</button>
            <button
              className="secondary"
              type="button"
              disabled={pending}
              onClick={() => window.location.reload()}
            >
              Clear filters
            </button>
          </div>
        </details>
      </form>
      {failed && (
        <p role="alert" className="notice">
          Search failed. Refresh your access and try again.
        </p>
      )}
      <div aria-live="polite" className="fine">
        {rows.length
          ? 'Showing memberships ' + (offset + 1) + '–' + (offset + Math.min(rows.length, pageSize))
          : 'No matching memberships. Try another filter or create a user.'}
      </div>
      {rows.length > 0 && (
        <div className="table-scroll" role="region" aria-label="Manage roster" tabIndex={0}>
          <table className="responsive-table" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">
                  Name
                </th>
                <th scope="col" role="columnheader">
                  Role / organization
                </th>
                <th scope="col" role="columnheader">
                  Grade / term
                </th>
                <th scope="col" role="columnheader">
                  Status
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.slice(0, pageSize).map((x) => (
                <tr role="row" key={x.id}>
                  <td role="cell">
                    <span className="cell-label" aria-hidden="true">
                      Name
                    </span>
                    <div className="cell-value">
                      <Link className="record-link" href={adminUrl(membership, 'detail', { target: x.id })}>
                        {x.display_name}
                      </Link>
                      <small>{x.email}</small>
                    </div>
                  </td>
                  <td role="cell">
                    <span className="cell-label" aria-hidden="true">
                      Role / organization
                    </span>
                    <div className="cell-value">
                      {roleNames[x.role]}
                      <small>{[...new Set([x.school_name, x.organization_name])].join(' · ')}</small>
                    </div>
                  </td>
                  <td role="cell">
                    <span className="cell-label" aria-hidden="true">
                      Grade / term
                    </span>
                    <div className="cell-value">
                      {x.grade ? 'Grade ' + x.grade : '—'}
                      <small>{x.term}</small>
                    </div>
                  </td>
                  <td role="cell">
                    <span className="cell-label" aria-hidden="true">
                      Status
                    </span>
                    <div className="cell-value">
                      <Status person={x} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="actions">
        {offset > 0 && (
          <button
            className="secondary"
            disabled={pending}
            onClick={() => load({ ...query, offset: offset - pageSize })}
          >
            Previous page
          </button>
        )}
        {rows.length > pageSize && (
          <button disabled={pending} onClick={() => load({ ...query, offset: offset + pageSize })}>
            Next page
          </button>
        )}
      </div>
    </>
  );
}
export function Status({ person: x }: { person: Person }) {
  return (
    <span
      className={
        'status-pill ' +
        (x.active && x.confirmed ? 'status-good' : x.active ? 'status-watch' : 'status-pending')
      }
    >
      {x.active ? (x.confirmed ? 'Active' : 'Awaiting activation') : 'Inactive'}
    </span>
  );
}

export function RosterForm({ membership, id }: { membership: string; id: string }) {
  const [csv, setCsv] = useState('');
  const [state, setState] = useState<AdminState>({});
  const preview = state.preview;
  return preview ? (
    <AdminForm
      membership={membership}
      operation="roster-apply"
      label="Apply roster"
      confirmation="I checked each identity and its authorized access."
      hint="Apply all validated rows in one transaction?"
    >
      <input type="hidden" name="id" value={state.requestId} />
      <input type="hidden" name="csv" value={csv} />
      <h2>Review {preview.length} validated rows</h2>
      <div className="table-scroll" role="region" aria-label="Roster import preview" tabIndex={0}>
        <table className="responsive-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                Name
              </th>
              <th scope="col" role="columnheader">
                Role
              </th>
              <th scope="col" role="columnheader">
                Organization
              </th>
              <th scope="col" role="columnheader">
                Grade / term
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {preview.map((r) => (
              <tr role="row" key={r.user_id}>
                <td role="cell">
                  <span className="cell-label" aria-hidden="true">
                    Name
                  </span>
                  <div className="cell-value">
                    {r.display_name}
                    <details>
                      <summary>Account ID</summary>
                      <code>{r.user_id}</code>
                    </details>
                  </div>
                </td>
                <td role="cell">
                  <span className="cell-label" aria-hidden="true">
                    Role
                  </span>
                  <div className="cell-value">{roleNames[r.role]}</div>
                </td>
                <td role="cell">
                  <span className="cell-label" aria-hidden="true">
                    Organization
                  </span>
                  <div className="cell-value">{r.organization}</div>
                </td>
                <td role="cell">
                  <span className="cell-label" aria-hidden="true">
                    Grade / term
                  </span>
                  <div className="cell-value">
                    {r.grade} {r.term}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="secondary" onClick={() => setState({})}>
        Edit input
      </button>
    </AdminForm>
  ) : (
    <AdminForm membership={membership} operation="roster-preview" label="Preview import" onResult={setState}>
      <input type="hidden" name="id" value={id} />
      <p>
        Use the following header and 1–100 rows for confirmed accounts without memberships. Supply grade and
        term only for students.
      </p>
      <code>user_id,organization_id,role,display_name,grade,term</code>
      <label>
        Paste CSV
        <textarea
          rows={8}
          maxLength={64000}
          name="csv"
          required
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
        />
      </label>
    </AdminForm>
  );
}

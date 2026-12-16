'use client';
import Link from 'next/link';
import { useState } from 'react';
import { learningUrl, type Learner } from '@/lib/learning/types';

// Filter the already-authorized roster in memory. Keep names out of request URLs and access logs.
export function LearnerSearch({ membership, learners }: { membership: string; learners: Learner[] }) {
  const [query, setQuery] = useState('');
  const filteredLearners = learners.filter((l) => l.learner_name.toLowerCase().includes(query));
  const url = (args: Record<string, string>) => learningUrl(membership, args);
  return (
    <section className="panel">
      <form
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(
            String(new FormData(e.currentTarget).get('q') ?? '')
              .trim()
              .toLowerCase(),
          );
        }}
      >
        <label>
          Find a learner
          <input name="q" maxLength={120} type="search" />
        </label>
        <button>Search</button>
      </form>
      <p className="fine" role="status">
        Matching learners · {filteredLearners.length}
      </p>
      <div className="table-scroll" role="region" aria-label="Learner search results" tabIndex={0}>
        <table className="responsive-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">
                Learner
              </th>
              <th scope="col" role="columnheader">
                Activities tried
              </th>
              <th scope="col" role="columnheader">
                Correct at least once
              </th>
              <th scope="col" role="columnheader">
                Action
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {filteredLearners.map((l) => (
              <tr role="row" key={l.student_membership_id}>
                <td role="cell">
                  <span className="cell-label" aria-hidden="true">
                    Learner
                  </span>
                  <div className="cell-value">
                    {l.grade === 1 ? (
                      <Link href={url({ view: 'students', student: l.student_membership_id })}>
                        {l.learner_name}
                      </Link>
                    ) : (
                      l.learner_name
                    )}
                    <br />
                    Grade {l.grade}
                  </div>
                </td>
                <td role="cell">
                  <span className="cell-label" aria-hidden="true">
                    Activities tried
                  </span>
                  <div className="cell-value">{l.activities}</div>
                </td>
                <td role="cell">
                  <span className="cell-label" aria-hidden="true">
                    Correct at least once
                  </span>
                  <div className="cell-value">{l.correct_activities}</div>
                </td>
                <td role="cell">
                  <span className="cell-label" aria-hidden="true">
                    Action
                  </span>
                  <div className="cell-value">
                    {l.grade === 1 ? (
                      <Link href={url({ view: 'create', student: l.student_membership_id })}>Assign</Link>
                    ) : (
                      <span>Grade {l.grade} content is not available yet.</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filteredLearners.length && <p>No matching learners.</p>}
    </section>
  );
}

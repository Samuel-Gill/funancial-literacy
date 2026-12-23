import {requireMembership} from '@/lib/auth/context';
import {preferences} from '@/lib/theme/preferences';
import {Shell} from '@/components/shell';
import {Brand} from '@/components/brand';
import Link from 'next/link';
import items from '@/content/grade1-practice-v1.json';
import lessonContent from '@/content/grade1-lessons-v1.json';

export const dynamic = 'force-dynamic';

type StudentSnapshot = {
  display_name: string;
  grade: number;
  activities: number;
  correct_activities: number;
  learning_goal: string | null;
};

export default async function Student({searchParams}: {searchParams: Promise<{membership?: string}>}) {
  const {membership} = await searchParams;
  const {client, user, m} = await requireMembership(membership, 'student');
  const p = await preferences(client, user.id, m.tenant_id, 'student');

  const snapshotResult = await client.rpc('student_home_overview', {p_membership: m.id});
  if (snapshotResult.error) throw Error('Cannot load student snapshot');
  const snapshot = (snapshotResult.data?.[0] ?? {
    display_name: 'Money Explorer',
    grade: 0,
    activities: 0,
    correct_activities: 0,
    learning_goal: null,
  }) as StudentSnapshot;

  const progressResult = await client.rpc('practice_progress', {p_membership: m.id});
  if (progressResult.error) throw Error('Cannot load progress');
  const progress = progressResult.data?.[0];
  const percent = Math.min(100, Math.round(((snapshot.correct_activities || 0) / items.length) * 100));

  return (
    <Shell kind="student" p={p} membership={m}>
      <div className="student-welcome branded-panel">
        <div>
          <p className="eyebrow">YOUR ADVENTURE</p>
          <h1>Hey {snapshot.display_name}!</h1>
          <p className="lead">Ready to explore earning, saving, spending and sharing?</p>
          {progress ? <>
          <p>
            You have discovered <strong>{progress?.activities ?? 0}</strong> of <strong>{items.length}</strong>{' '}
            Grade 1 activities and solved <strong>{snapshot.correct_activities}</strong> correctly at least once.
          </p>
          <div className="progress-card">
            <div className="progress-row">
              <span>Adventure progress</span>
              <strong>{percent}%</strong>
            </div>
            <progress max={items.length} value={snapshot.correct_activities} />
            <p className="fine">Goal: {snapshot.learning_goal ?? 'Keep practicing one step at a time.'}</p>
          </div>
          </> : <p className="notice">{snapshot.grade ? `Grade ${snapshot.grade} adventures are coming soon. The current Money Map is for Grade 1.` : 'Ask your teacher to check your enrollment.'}</p>}
          <div className="actions">
            {progress && <Link className="button" href={`/student/lesson?membership=${m.id}&lesson=${lessonContent.lessons[0].id}`}>
              Start exploring →
            </Link>}
            <Link className="button secondary" href={`/settings?membership=${m.id}`}>
              Change theme
            </Link>
          </div>
        </div>
        <Brand mascot width={420} height={330} priority />
      </div>

      <section className="tiles feature-grid">
        <article>
          <span className="tile-icon">🪙</span>
          <h2>Coin counting</h2>
          <p>Practice pennies, compare amounts and build money confidence with hands-on choices.</p>
        </article>
        <article>
          <span className="tile-icon">🐷</span>
          <h2>Savings goals</h2>
          <p>Discover how small steps can add up when you plan and save for something important.</p>
        </article>
        <article>
          <span className="tile-icon">🧮</span>
          <h2>Smart choices</h2>
          <p>Use prices, needs and wants, and simple math to make thoughtful money decisions.</p>
        </article>
      </section>

      <section className="panel"><h2>My tasks</h2><p>See what your teacher has assigned, send your answers and read your feedback.</p><Link className="button" href={`/learning?membership=${m.id}`}>Open my tasks</Link></section>
      <h2>Money Map</h2>
      {progress ? (
        <div className="map">
          {lessonContent.lessons.map((lesson, i) => (
            <article key={lesson.id} className="map-stop lesson-stop">
              <span className="stop-number" aria-hidden="true">
                {lesson.badge || i + 1}
              </span>
              <p className="eyebrow">Stop {i + 1} · pages {lesson.pages}</p>
              <h3>{lesson.title}</h3>
              <p>{lesson.focus}</p>
              <p className="fine">{lesson.activity_ids.length} activities</p>
              <Link className="button" href={`/student/lesson?membership=${m.id}&lesson=${lesson.id}`}>
                Open lesson
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p>No Grade 1 practice assigned to this enrollment.</p>
      )}

      <p className="notice">
        For practice only. You can try each activity again.
      </p>
    </Shell>
  );
}

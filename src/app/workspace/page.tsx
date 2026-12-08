import Link from 'next/link';
import {context} from '@/lib/auth/context';
import {signOut} from '../login/actions';
import {Brand} from '@/components/brand';

export const dynamic = 'force-dynamic';

const workspaceCopy: Record<string, {title: string; note: string; cta: string}> = {
  student: {
    title: 'Student adventure',
    note: 'Launch the Money Map, continue practice and personalize the learning experience.',
    cta: 'Open adventure',
  },
  teacher: {
    title: 'Teacher workspace',
    note: 'See class practice summaries, teaching prompts and recommended next steps.',
    cta: 'Open teacher portal',
  },
  parent: {
    title: 'Family workspace',
    note: 'Follow your linked learner and try simple financial literacy activities at home.',
    cta: 'Open parent portal',
  },
};

export default async function Workspace() {
  const {memberships} = await context();

  return (
    <main id="main" className="adult" data-theme="professional">
      <header className="topbar">
        <div className="brand">
          <Brand width={56} height={56} priority />
          Funancial Literacy
        </div>
        <div className="actions">
          <Link className="button secondary" href="/">
            Home
          </Link>
          <form action={signOut}>
            <button className="secondary">Sign out</button>
          </form>
        </div>
      </header>
      <section className="content">
        <div className="section-banner">
          <div>
            <p className="eyebrow">ACCOUNT ACCESS</p>
            <h1>Choose a workspace</h1>
            <p className="lead">Only your current assigned memberships are shown.</p>
          </div>
          <Brand mascot width={260} height={210} className="workspace-mascot" />
        </div>

        <div className="tiles workspace-cards">
          {memberships.map((m) => {
            const copy = workspaceCopy[m.role] ?? {
              title: 'Professional workspace',
              note: 'Role-specific management tools will appear here as the platform expands.',
              cta: 'Open workspace',
            };
            return (
              <article key={m.id}>
                <p className="eyebrow">{m.role.replaceAll('_', ' ')}</p>
                <h2>{copy.title}</h2>
                <p>{m.tenants?.name ?? 'Assigned organization'}</p>
                <p className="fine">{copy.note}</p>
                <Link className="button" href={`/${m.role === 'student' ? 'student' : ['platform_admin','district_admin','school_admin'].includes(m.role) ? 'admin' : 'adult'}?membership=${m.id}`}>
                  {copy.cta}
                </Link>
              </article>
            );
          })}
        </div>

        {!memberships.length && <p className="notice">No active access has been assigned. Contact your administrator.</p>}
      </section>
    </main>
  );
}

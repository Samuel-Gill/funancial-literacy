import { redirect } from 'next/navigation';
import { context, preferred } from '@/lib/auth/context';
import { labels, workspaceName } from '@/lib/auth/workspaces.mjs';
import { selectWorkspace, signOut } from '../login/actions';
import { Brand } from '@/components/brand';

export const dynamic = 'force-dynamic';
export default async function Workspace({ searchParams }: { searchParams: Promise<{ switch?: string }> }) {
  const { memberships } = await context();
  const next = await preferred(memberships);
  const parents = memberships.filter(m => m.role === 'parent');
  const choices = memberships.filter(m => m.role !== 'parent');
  if (parents.length) choices.push(parents[0]);
  if (next !== '/workspace' && (choices.length === 1 || (await searchParams).switch !== '1'))
    redirect(next);
  return (
    <main id="main" className="adult" data-theme="professional">
      <header className="topbar">
        <div className="brand">
          <Brand width={54} height={54} />
          Funancial Literacy
        </div>
        <form action={signOut}>
          <button className="secondary">Sign out</button>
        </form>
      </header>
      <section className="content">
        <h1>{memberships.length ? 'Choose a workspace' : 'Access pending'}</h1>
        {memberships.length ? (
          <>
            <p>We’ll remember your choice on this browser while you have access.</p>
            <form action={selectWorkspace} className="tiles">
              {choices.map((m) => (
                <button className="workspace-choice secondary" key={m.id} name="membership" value={m.id}>
                  <strong>{labels[m.role]}</strong>
                  <span>{m.role === 'parent' ? `My family · ${parents.length} school membership${parents.length === 1 ? '' : 's'}` : workspaceName(m)}</span>
                </button>
              ))}
            </form>
          </>
        ) : (
          <p className="notice">
            No active workspace is assigned. Contact your administrator to check your access.
          </p>
        )}
      </section>
    </main>
  );
}

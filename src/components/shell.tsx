import Link from 'next/link';
import { Brand } from './brand';
import { WorkspaceMenu } from './workspace-menu';
import type { Preferences } from '@/lib/theme/preferences';
import { signOut } from '@/app/login/actions';

import type { Membership } from '@/lib/auth/context';
import { dashboard, labels, workspaceName } from '@/lib/auth/workspaces.mjs';

export function Shell({
  kind,
  p,
  membership,
  children,
  family = false,
}: {
  kind: 'student' | 'adult';
  p: Preferences;
  membership: Membership;
  children: React.ReactNode;
  family?: boolean;
}) {
  return (
    <main
      id="main"
      className={kind}
      data-theme={p.high_contrast ? 'contrast' : p.theme}
      data-large={p.large_text}
      data-reduced={p.reduced_motion}
      data-density={kind === 'adult' ? p.density : 'comfortable'}
    >
      <header className="topbar workspace-topbar">
        <Link className="brand" href={dashboard(membership)}>
          <Brand width={54} height={54} />
          <span className="brand-copy">
            <strong>Funancial Literacy</strong>
            <small>Make it Make Cents!</small>
          </span>
        </Link>
        <div className="identity">
          <strong>{labels[membership.role]}</strong>
          <span>{family ? 'My family · All authorized schools' : workspaceName(membership)}</span>
        </div>
        <WorkspaceMenu>
          <Link href={dashboard(membership)}>Dashboard</Link>
          <Link href={`/settings?membership=${membership.id}`}>Appearance</Link>
          {membership.multiple && <Link href="/workspace?switch=1">Switch workspace</Link>}
          <form action={signOut}>
            <button className="secondary">Sign out</button>
          </form>
        </WorkspaceMenu>
        {membership.relaxed_until && (
          <div className="staging-alert" role="status">
            Synthetic staging only · Administrator MFA relaxed until{' '}
            {new Date(membership.relaxed_until).toISOString().replace('T', ' ').slice(0, 16)} UTC
          </div>
        )}
      </header>
      <section className="content">{children}</section>
    </main>
  );
}

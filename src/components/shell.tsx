import Link from 'next/link';
import {Brand} from './brand';
import {WorkspaceMenu} from './workspace-menu';
import type {Preferences} from '@/lib/theme/preferences';
import {signOut} from '@/app/login/actions';

export function Shell({
  kind,
  p,
  membership,
  children,
}: {
  kind: 'student' | 'adult';
  p: Preferences;
  membership: string;
  children: React.ReactNode;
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
        <Link className="brand" href={`/${kind}?membership=${membership}`}>
          <Brand width={54} height={54} />
          <span className="brand-copy">
            <strong>Funancial Literacy</strong>
            <small>Make it Make Cents!</small>
          </span>
        </Link>
        <WorkspaceMenu>
          <Link href={`/${kind}?membership=${membership}`}>Dashboard</Link>
          <Link href={`/settings?membership=${membership}`}>Appearance</Link>
          <Link href="/workspace">Switch workspace</Link>
          <form action={signOut}>
            <button className="secondary">Sign out</button>
          </form>
        </WorkspaceMenu>
      </header>
      <section className="content">{children}</section>
    </main>
  );
}

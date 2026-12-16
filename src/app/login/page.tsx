import Link from 'next/link';
import { Brand } from '@/components/brand';
import { signIn } from './actions';

export default async function Login({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;

  return (
    <main id="main" className="login" data-theme="professional">
      <section className="panel login-panel">
        <Link href="/" className="brand">
          <Brand width={56} height={56} priority />
          <span className="brand-copy">
            <strong>Funancial Literacy</strong>
            <small>Make it Make Cents!</small>
          </span>
        </Link>
        <h1>Welcome back</h1>
        <p>Sign in with your school or family account.</p>
        {state === 'activated' ? (
          <p role="status" className="notice">
            Password set. You can sign in now.
          </p>
        ) : state === 'setup' ? (
          <p role="alert" className="notice">
            Supabase is not configured. Follow the README first.
          </p>
        ) : state === 'invalid' ? (
          <p role="alert" className="notice">
            Unable to sign in. Check your credentials or ask your administrator.
          </p>
        ) : null}
        <form action={signIn}>
          <label>
            Email or student username
            <input
              name="email"
              type="text"
              autoCapitalize="none"
              autoComplete="username"
              required
              maxLength={254}
            />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required maxLength={256} />
          </label>
          <button type="submit">Sign in</button>
        </form>
        <p className="fine">
          <Link href="/login/activate">Activate account or use a recovery code</Link>
          <br />
          Ask your administrator for a code. Synthetic staging only.
        </p>
      </section>
    </main>
  );
}

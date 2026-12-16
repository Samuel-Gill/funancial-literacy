import Link from 'next/link';
import { setPassword } from '../actions';
import { Brand } from '@/components/brand';
export default async function Activate({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;
  return (
    <main id="main" className="login" data-theme="professional">
      <section className="panel login-panel">
        <Brand width={56} height={56} />
        <h1>Set your password</h1>
        <p>
          Enter the code sent to your account mailbox. For a student test account, use the school’s test
          inbox.
        </p>
        {state && (
          <p className="notice" role="alert">
            {state === 'input'
              ? 'Check the code and both password fields.'
              : state === 'policy'
                ? 'Password update unavailable. Ask your account administrator about password rules or authenticator recovery.'
                : 'The code could not be verified. Request a fresh code if it expired.'}
          </p>
        )}
        <form action={setPassword}>
          <label>
            Email or student username
            <input name="email" autoComplete="username" autoCapitalize="none" required maxLength={254} />
          </label>
          <label>
            One-time code
            <input
              name="token"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6,10}"
              required
            />
          </label>
          <label>
            New password (12 or more characters)
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
            />
          </label>
          <label>
            Repeat password
            <input
              name="repeat"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
            />
          </label>
          <button>Set password</button>
        </form>
        <Link href="/login">Return to sign in</Link>
      </section>
    </main>
  );
}

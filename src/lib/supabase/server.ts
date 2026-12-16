import 'server-only';
import { stagingProof } from '@/lib/auth/staging.mjs';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
export async function db(verifiedUserId?: string) {
  const store = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Supabase environment is not configured');
  const proof = stagingProof(process.env, verifiedUserId);
  return createServerClient(url, key, {
    global: {
      fetch: async (input, init) => {
        if (!proof || !String(input).startsWith(url + '/rest/v1/')) return fetch(input, init);
        const headers = new Headers(init?.headers);
        headers.set('x-fl-staging-proof', proof);
        return fetch(input, { ...init, headers, cache: 'no-store' });
      },
    },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        try {
          values.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* Server Components cannot write cookies; proxy refreshes. */
        }
      },
    },
  });
}

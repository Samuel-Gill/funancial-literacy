'use server';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';
import { db } from '@/lib/supabase/server';
import { context, preferred } from '@/lib/auth/context';
import { dashboard } from '@/lib/auth/workspaces.mjs';
import { loginAddress } from '@/lib/auth/staging.mjs';

const credentials = z.object({ email: z.email().max(254), password: z.string().min(1).max(256) });
function input(form: FormData) {
  return { email: loginAddress(form.get('email'), process.env), password: form.get('password') };
}
export async function signIn(form: FormData) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
    redirect('/login?state=setup');
  const parsed = credentials.safeParse(input(form));
  if (!parsed.success) redirect('/login?state=invalid');
  const client = await db();
  const { error } = await client.auth.signInWithPassword(parsed.data);
  if (error) redirect('/login?state=invalid');
  const { memberships } = await context();
  redirect(await preferred(memberships));
}
export async function selectWorkspace(form: FormData) {
  const { memberships } = await context();
  const m = memberships.find((item) => item.id === form.get('membership'));
  if (!m) redirect(await preferred(memberships));
  (await cookies()).set('fl-workspace', m.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 2592000,
  });
  redirect(dashboard(m));
}
export async function signOut() {
  const client = await db();
  const { error } = await client.auth.signOut();
  if (error) throw new Error('Sign-out failed. Please try again.');
  redirect('/login');
}

// The one-time provider session stays on the server, separate from any signed-in browser.
export async function setPassword(form: FormData) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) redirect('/login?state=setup');
  const parsed = credentials
    .extend({ password: z.string().min(12).max(128), token: z.string().regex(/^\d{6,10}$/) })
    .safeParse({ ...input(form), token: form.get('token') });
  if (!parsed.success || parsed.data.password !== form.get('repeat'))
    redirect('/login/activate?state=input');
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { email, token, password } = parsed.data;
  const result = await client.auth.verifyOtp({ email, token, type: 'recovery' });
  if (result.error || !result.data.user || !result.data.session) redirect('/login/activate?state=code');
  const updated = await client.auth.updateUser({ password });
  await client.auth.signOut({ scope: 'local' });
  if (updated.error) redirect('/login/activate?state=policy');
  redirect('/login?state=activated');
}

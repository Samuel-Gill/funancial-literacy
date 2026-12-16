import 'server-only';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { db } from '@/lib/supabase/server';
import { dashboard, destination, isAdmin, labels } from './workspaces.mjs';

export type Membership = {
  id: string;
  tenant_id: string;
  role: keyof typeof labels;
  organization_id: string;
  tenants: { name: string };
  organization: string;
  parent: string | null;
  verified: boolean;
  multiple: boolean;
  relaxed_until: string | null;
};

export async function context() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    redirect('/login?state=setup');
  }
  const session = await db();
  const {
    data: { user },
    error,
  } = await session.auth.getUser();
  if (error || !user) redirect('/login');
  const client = await db(user.id);
  const result = await client.rpc('my_workspaces');
  if (result.error || !Array.isArray(result.data)) {
    console.error('[auth.workspaces]', { status: result.status });
    throw new Error('Could not read assigned access');
  }
  const memberships = (result.data as Omit<Membership, 'multiple'>[]).map((m) => ({
    ...m,
    multiple: result.data.length > 1,
  }));
  return { client, user, memberships };
}

export async function preferred(memberships: Membership[]) {
  return destination(memberships, (await cookies()).get('fl-workspace')?.value);
}

export async function requireMembership(
  id: string | undefined,
  kind: 'student' | 'adult' | 'either',
  verificationPage = false,
) {
  const c = await context();
  const m = c.memberships.find(
    (x) =>
      x.id === id &&
      (kind === 'either' || (kind === 'student' ? x.role === 'student' : x.role !== 'student')),
  );
  if (!m) redirect(await preferred(c.memberships));
  if (!verificationPage && isAdmin(m.role) && !m.verified && !m.relaxed_until) redirect(dashboard(m));
  return { ...c, m };
}

export async function requireAdmin(id: string | undefined, verificationPage = false) {
  const c = await requireMembership(id, 'adult', verificationPage);
  if (!isAdmin(c.m.role)) redirect(dashboard(c.m));
  return c;
}

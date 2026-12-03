import 'server-only';
import { redirect } from 'next/navigation';
import { db } from '@/lib/supabase/server';

export type Membership = {
  id: string;
  tenant_id: string;
  role: string;
  organization_id: string | null;
  tenants: { name: string } | null;
};
type MembershipRow = Omit<Membership, 'tenants'>;

export async function context() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    redirect('/login?state=setup');
  }
  const client = await db();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect('/login');

  // Keep both reads under the caller's existing RLS-protected session.
  // Avoid relying on PostgREST embedded relationship resolution here.
  const membershipResult = await client.from('memberships')
    .select('id,tenant_id,role,organization_id')
    .eq('user_id', user.id)
    .eq('active', true)
    .order('id')
    .limit(100);
  if (membershipResult.error) {
    console.error('[auth.context] Membership lookup failed', {
      code: membershipResult.error.code || 'unknown',
      status: membershipResult.status,
    });
    throw new Error('Could not read assigned access');
  }
  const rows: MembershipRow[] = membershipResult.data ?? [];
  if (rows.length === 0) return { client, user, memberships: [] as Membership[] };

  const tenantIds = [...new Set(rows.map(row => row.tenant_id))];
  const tenantResult = await client.from('tenants')
    .select('id,name')
    .in('id', tenantIds)
    .eq('active', true);
  if (tenantResult.error) {
    console.error('[auth.context] Tenant lookup failed', {
      code: tenantResult.error.code || 'unknown',
      status: tenantResult.status,
    });
    throw new Error('Could not read assigned access');
  }
  const names = new Map<string, string>();
  for (const row of tenantResult.data ?? []) names.set(row.id, row.name);
  const memberships: Membership[] = [];
  for (const row of rows) {
    const name = names.get(row.tenant_id);
    // Fail closed if the tenant is no longer visible or active.
    if (name !== undefined) memberships.push({ ...row, tenants: { name } });
  }
  if (memberships.length !== rows.length) {
    console.warn('[auth.context] Memberships omitted because tenant is not visible', {
      count: rows.length - memberships.length,
    });
  }
  return { client, user, memberships };
}

export async function requireMembership(id: string | undefined, kind: 'student' | 'adult' | 'either') {
  const c = await context();
  const m = c.memberships.find(x => x.id === id && (kind === 'either' || (kind === 'student' ? x.role === 'student' : x.role !== 'student')));
  if (!m) redirect('/workspace');
  return { ...c, m };
}

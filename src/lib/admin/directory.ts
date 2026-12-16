import 'server-only';
import type { db } from '@/lib/supabase/server';
import type { Org, Person, GuardianLink, Metric, Audit, RequestRow } from './types';

export type Caller = { client: Awaited<ReturnType<typeof db>>; m: { id: string; role: string } };
type Directory = {
  organizations: Org[];
  users: Person[];
  guardians: GuardianLink[];
  overview: Metric;
  audit: Audit[];
  requests: RequestRow[];
};
export async function directory<V extends keyof Directory>(
  { client, m }: Caller,
  view: V,
  filter: Record<string, unknown> = {},
): Promise<Directory[V]> {
  const { data, error } = await client.rpc('admin_directory', {
    p_membership: m.id,
    p_view: view,
    p_filter: filter,
  });
  if (error) {
    console.error('[admin.directory]', { view, code: error.code });
    throw Error('Unable to load administration. Refresh and check your access.');
  }
  return data;
}

export function reason(code: string) {
  const messages: Record<string, string> = {
    FL001: 'Assign another active school administrator first.',
    FL002: 'This record has changed. Reload and review the latest details before saving.',
    FL003: 'Move classrooms separately from a grade or term correction. Reactivate the student first.',
    FL004: 'Finish or review open assignments before moving this student or leaving Grade 1.',
    FL005: 'Too many requests. Wait ten minutes before trying again.',
    FL006:
      'The request could not be reconciled. Check pending requests or ask the account operator for help.',
    FL007: 'Contact central support for recovery of a shared or restricted account.',
    '23505': 'A matching membership or term already exists. Review existing records first.',
    '42501': 'Your session or permissions changed. Reload and check your workspace.',
  };
  return (
    messages[code] ?? 'Change could not be confirmed. Review the fields, refresh, and check your access.'
  );
}

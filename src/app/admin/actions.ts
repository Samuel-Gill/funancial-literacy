'use server';
import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/context';
import { parseRoster } from '@/lib/admin/csv.mjs';
import { directory, reason } from '@/lib/admin/directory';
import { provision, requestMail } from '@/lib/admin/provision';
import { adminUrl, orgLabel, roleNames, type SelectOption, type AdminState } from '@/lib/admin/types';

const uuid = z.uuid();
const optionalId = uuid.optional();
const filters = z
  .object({
    q: z.string().max(254).optional(),
    offset: z.number().int().min(0).max(100000).optional(),
    role: z.enum(['teacher', 'student', 'parent', 'school_admin']).optional(),
    school: optionalId,
    class: optionalId,
    grade: z.number().int().min(1).max(5).optional(),
    active: z.boolean().optional(),
  })
  .strict();
const row = z
  .object({
    user_id: uuid,
    organization_id: uuid,
    role: z.enum(['student', 'teacher', 'parent', 'school_admin']),
    display_name: z.string().trim().min(1).max(120),
    grade: z.enum(['', '1', '2', '3', '4', '5']),
    term: z.string().trim().max(80),
  })
  .refine((r) => (r.role === 'student' ? !!r.grade && !!r.term : !r.grade && !r.term));

export async function findMembers(id: string, input: unknown) {
  const c = await requireAdmin(uuid.parse(id));
  return directory(c, 'users', filters.parse(input));
}
export async function options(id: string, input: unknown): Promise<SelectOption[]> {
  const c = await requireAdmin(uuid.parse(id));
  const { type, ...query } = z
    .object({
      type: z.enum(['district', 'school', 'class', 'student', 'teacher', 'parent', 'member']),
      q: z.string().max(150),
      school: optionalId,
      offset: z.number().int().min(0).max(100000),
    })
    .parse(input);
  if (['district', 'school', 'class'].includes(type)) {
    const list = await directory(c, 'organizations', { ...query, kind: type });
    return list.map((o) => ({ id: o.id, label: orgLabel(o) }));
  }
  const list = await directory(c, 'users', {
    ...query,
    active: true,
    role: type === 'member' ? undefined : type,
  });
  return list.map((p) => ({
    id: p.id,
    label: [p.display_name, roleNames[p.role], p.organization_name, p.email].filter(Boolean).join(' · '),
  }));
}

export async function adminAction(form: FormData): Promise<AdminState> {
  const raw = Object.fromEntries(form);
  const mid = uuid.safeParse(raw.membership);
  if (!mid.success) return { error: 'Reload the administration workspace.' };
  const c = await requireAdmin(mid.data);
  const { client, m } = c;
  const base = { p_membership: m.id },
    op = raw.operation;
  if (op !== 'organization' && op !== 'roster-preview' && raw.confirmed !== 'on')
    return { error: 'Confirm this change first.' };
  let fn: string,
    args: Record<string, unknown>,
    view = 'users';
  let target: string | undefined;
  let notice = 'saved';
  if (op === 'create' || op === 'resume' || op === 'mail') {
    if (op === 'mail' && !uuid.safeParse(raw.target).success) return { error: 'Choose a member.' };
    const result = op === 'mail' ? await requestMail(c, String(raw.target)) : await provision(c, form);
    if ('error' in result) return result;
    view = m.role === 'platform_admin' ? 'requests' : 'detail';
    target = result.target;
    // Only the latest action in this browser can show its receipt. A URL alone is insufficient.
    notice = randomUUID();
    (await cookies()).set('fl-code-request', [notice, m.id, target, result.mail, op].join(':'), {
      path: '/admin',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 90,
    });
  } else if (op === 'roster-preview' || op === 'roster-apply') {
    const id = uuid.safeParse(raw.id);
    if (!id.success) return { error: 'Start a new import.' };
    let input: unknown;
    try {
      input = parseRoster(raw.csv);
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Invalid CSV.' };
    }
    const v = z.array(row).min(1).max(100).safeParse(input);
    if (!v.success) {
      const issue = v.error.issues[0];
      return {
        error:
          'Row ' +
          (Number(issue.path[0]) + 2) +
          ': check ' +
          String(issue.path[1] ?? 'grade and term for this role').replaceAll('_', ' ') +
          '.',
      };
    }
    const ids = new Set<string>();
    for (const [i, r] of v.data.entries()) {
      const key = r.user_id.toLowerCase();
      if (ids.has(key))
        return { error: 'Row ' + (i + 2) + ' repeats an identity. Keep only one row per account.' };
      ids.add(key);
    }
    const orgs = await directory(c, 'organizations', {
      ids: v.data.map((r) => r.organization_id.toLowerCase()),
    });
    const preview = v.data.map((r) => {
      const o = orgs.find((x) => x.id === r.organization_id.toLowerCase());
      return { ...r, organization: o ? orgLabel(o) : '' };
    });
    const outside = preview.findIndex((r) => !r.organization);
    if (outside !== -1)
      return { error: 'Row ' + (outside + 2) + ' needs an organization in your workspace.' };
    const result = await client.rpc('admin_roster', {
      ...base,
      p_id: id.data,
      p_rows: v.data,
      p_preview: op === 'roster-preview',
    });
    if (result.error)
      return {
        error:
          'Import not confirmed. Check confirmed, unassigned identities and the role for each organization. Each batch is atomic.',
      };
    if (op === 'roster-preview') return { preview, requestId: id.data };
  } else {
    if (op === 'organization') {
      const v = z
        .object({
          id: uuid,
          parent: uuid,
          kind: z.enum(['school', 'class']),
          name: z.string().trim().min(1).max(150),
        })
        .safeParse(raw);
      if (!v.success) return { error: 'Choose a parent organization and enter a name.' };
      fn = 'admin_create_organization';
      args = { p_id: v.data.id, p_parent: v.data.parent, p_kind: v.data.kind, p_name: v.data.name };
      view = v.data.kind === 'school' ? 'schools' : 'classes';
    } else if (op === 'active') {
      const v = z.object({ target: uuid, active: z.enum(['true', 'false']) }).safeParse(raw);
      if (!v.success) return { error: 'Check the membership change.' };
      fn = 'admin_set_active';
      args = { p_target: v.data.target, p_active: v.data.active === 'true' };
      view = 'detail';
      target = v.data.target;
    } else if (op === 'guardian') {
      const v = z
        .object({ guardian: uuid, student: uuid, authorized: z.enum(['true', 'false']) })
        .safeParse(raw);
      if (!v.success) return { error: 'Choose both accounts and verify school authorization.' };
      fn = 'admin_guardian_link';
      args = {
        p_guardian: v.data.guardian,
        p_student: v.data.student,
        p_authorized: v.data.authorized === 'true',
      };
      view = 'guardians';
    } else if (op === 'edit' || op === 'move') {
      const v = z
        .object({
          target: uuid,
          revision: z.coerce.number().int().positive(),
          name: z.string().trim().min(1).max(120),
          grade: z.enum(['1', '2', '3', '4', '5']).optional(),
          term: z.string().trim().min(1).max(80).optional(),
          organization: optionalId,
          reason: z.string().trim().min(3).max(200),
        })
        .safeParse(raw);
      if (!v.success) return { error: 'Check the display name, enrollment details and reason.' };
      const p = v.data;
      fn = 'admin_edit_profile';
      args = {
        p_target: p.target,
        p_name: p.name,
        p_revision: p.revision,
        p_grade: p.grade ? Number(p.grade) : null,
        p_term: p.term ?? null,
        p_class: p.organization ?? null,
        p_move: op === 'move',
        p_reason: p.reason,
      };
      view = 'detail';
      target = p.target;
    } else if (op === 'role') {
      const v = z
        .object({
          target: uuid,
          role: z.enum(['parent', 'teacher', 'school_admin']),
          school: uuid,
          organization: optionalId,
        })
        .safeParse(raw);
      if (!v.success || (v.data.role === 'teacher' && !v.data.organization))
        return { error: 'Choose a permitted role and destination.' };
      fn = 'admin_add_role';
      args = {
        p_target: v.data.target,
        p_role: v.data.role,
        p_org: v.data.role === 'teacher' ? v.data.organization : v.data.school,
      };
    } else return { error: 'Unknown operation.' };
    const result = await client.rpc(fn, { ...base, ...args });
    if (result.error) {
      console.error('[admin.mutation]', { operation: op, code: result.error.code });
      return { error: reason(result.error.code) };
    }
    if (op === 'role') {
      view = 'detail';
      target = result.data;
    }
  }
  revalidatePath('/admin');
  redirect(adminUrl(m.id, view, target ? { target, notice } : { notice }));
}

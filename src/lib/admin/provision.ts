import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { studentDomain, loginAddress } from '@/lib/auth/staging.mjs';
import { requestCode, type mailMessages } from './mail.mjs';
import { reason, type Caller } from './directory';

const detached = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } };
const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
export function configuration() {
  return { configured: !!process.env.SUPABASE_SECRET_KEY, students: !!studentDomain(process.env) };
}

// Never export a client with elevated privileges or use it for application data.
async function createIdentity(email: string, id: string) {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return false;
  const admin = createClient(url(), secret, detached).auth.admin;
  const { data, error } = await admin.createUser({
    email,
    email_confirm: false,
    app_metadata: { fl_request: id },
  });
  return !error && data.user?.app_metadata.fl_request === id;
}
export type AccountResult = { error: string } | { target: string; mail: keyof typeof mailMessages };

export async function requestMail(
  { m, client }: Caller,
  target: string,
  initial = false,
): Promise<AccountResult> {
  const mail = await requestCode(
    initial,
    () => client.rpc('admin_request_mail', { p_membership: m.id, p_target: target, p_initial: initial }),
    (address) => {
      // Only the authorized RPC supplies this destination. Keep the user's session isolated.
      const auth = createClient(url(), process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, detached).auth;
      return auth.resetPasswordForEmail(address);
    },
  );
  return { target, mail };
}

const uuid = z.uuid();
const name = z.string().trim().min(1).max(120);
const schema = z.discriminatedUnion('role', [
  z.object({ role: z.literal('district_admin'), district: z.string().trim().min(1).max(150), name }),
  z.object({ role: z.enum(['school_admin', 'parent']), school: uuid, name }),
  z.object({ role: z.literal('teacher'), school: uuid, organization: uuid, name }),
  z.object({
    role: z.literal('student'),
    school: uuid,
    organization: uuid,
    name,
    grade: z.enum(['1', '2', '3', '4', '5']),
    term: z.string().trim().min(1).max(80),
    guardian: uuid.optional(),
  }),
]);

export async function provision(c: Caller, form: FormData): Promise<AccountResult> {
  const id = uuid.safeParse(form.get('id'));
  if (!id.success) return { error: 'Reload to start a new request.' };
  const base = { p_membership: c.m.id, p_id: id.data };
  const failed =
    'Setup could not be confirmed. Check Users or Account requests before retrying. Existing or shared identities require central review.';
  try {
    if (form.get('operation') === 'create') {
      if (!configuration().configured)
        return { error: 'Account creation requires a server secret. Contact the deployment operator.' };
      const raw = Object.fromEntries(form);
      const parsed = schema.safeParse({ ...raw, guardian: raw.guardian || undefined });
      if (!parsed.success)
        return { error: 'Check the role, name, school, classroom and required enrollment fields.' };
      const p = parsed.data;
      if (
        (p.role === 'district_admin') !== (c.m.role === 'platform_admin') ||
        (p.role === 'school_admin' && c.m.role !== 'district_admin')
      )
        return { error: 'This role cannot be assigned here.' };
      if (
        p.role === 'student' &&
        (!configuration().students || typeof raw.email !== 'string' || raw.email.includes('@'))
      )
        return { error: 'Use a synthetic student username on a configured staging project.' };
      const email = z
        .email()
        .max(254)
        .safeParse(
          p.role === 'student'
            ? loginAddress(raw.email, process.env)
            : String(raw.email ?? '')
                .trim()
                .toLowerCase(),
        );
      if (!email.success) return { error: 'Check the account email or test username.' };
      const payload = 'school' in p && !('organization' in p) ? { ...p, organization: p.school } : p;
      const { data, error } = await c.client.rpc('admin_prepare_account', {
        ...base,
        p_email: email.data,
        p_payload: payload,
      });
      if (error) return { error: reason(error.code) };
      if (data === 'create') {
        if (!(await createIdentity(email.data, id.data))) return { error: failed };
      } else if (data !== 'resume' && data !== 'complete') return { error: failed };
    }
    const final = await c.client.rpc('admin_finish_account', base);
    if (final.error || !final.data) return { error: failed };
    // The membership is committed even if the separate email operation is interrupted.
    return requestMail(c, final.data, true);
  } catch {
    console.error('[admin.provision]', { event: 'provider_unavailable' });
    return { error: failed };
  }
}

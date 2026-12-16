import { createHash, createHmac } from 'node:crypto';

export function stagingProject(env) {
  if (
    env.FL_ENVIRONMENT !== 'synthetic-staging' ||
    env.VERCEL_ENV === 'production' ||
    env.VERCEL_TARGET_ENV === 'production'
  )
    return false;
  const ref = env.FL_STAGING_PROJECT || '';
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  if (ref === 'local')
    return !env.VERCEL && ['http://127.0.0.1:54321', 'http://localhost:54321'].includes(url);
  return /^[a-z0-9]{20}$/.test(ref) && url === 'https://' + ref + '.supabase.co';
}

export function stagingProof(env, user, now = Date.now()) {
  const end = Date.parse(env.FL_MFA_UNTIL || '');
  if (
    !user ||
    !stagingProject(env) ||
    !/^[a-f0-9]{64}$/.test(env.FL_MFA_KEY || '') ||
    !Number.isFinite(end) ||
    end <= now ||
    end - now > 604800000
  )
    return;
  const key = createHash('sha256').update(env.FL_MFA_KEY).digest();
  const payload = [
    env.NEXT_PUBLIC_SUPABASE_URL + '/auth/v1',
    user,
    Math.floor(end / 1000),
    Math.floor(now / 60000),
  ];
  return createHmac('sha256', key).update(payload.join('|')).digest('hex');
}

export function studentDomain(env) {
  const domain = env.FL_STUDENT_DOMAIN?.trim().toLowerCase();
  return stagingProject(env) && domain && /^(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/.test(domain)
    ? domain
    : undefined;
}

export function loginAddress(input, env) {
  if (typeof input !== 'string') return '';
  const name = input.trim().toLowerCase();
  if (name.includes('@')) return name;
  const domain = studentDomain(env);
  return domain && /^[a-z0-9][a-z0-9_-]{2,39}$/.test(name) ? name + '@' + domain : '';
}

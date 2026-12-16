// Operator utility. Produces SQL on stdout for private review, never connects to a database.
import { createHash } from 'node:crypto';
import { stagingProject, stagingProof } from '../src/lib/auth/staging.mjs';

const [mode, reason] = process.argv.slice(2);
const env = process.env;
if (
  !stagingProject(env) ||
  !['enable', 'restore'].includes(mode) ||
  !/^[A-Za-z0-9 _.-]{3,100}$/.test(reason || '')
) {
  throw Error(
    'Expected an explicitly identified synthetic project, enable or restore, and a short change ticket.',
  );
}
const issuer = env.NEXT_PUBLIC_SUPABASE_URL + '/auth/v1';
let expires = 'null',
  verifier = 'null';
if (mode === 'enable') {
  if (
    !stagingProof(env, 'configuration-check') ||
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(env.FL_MFA_UNTIL)
  ) {
    throw Error('Provide a new 64-character lowercase hex key and a future UTC expiry within seven days.');
  }
  expires = "'" + new Date(env.FL_MFA_UNTIL).toISOString() + "'";
  verifier = "decode('" + createHash('sha256').update(env.FL_MFA_KEY).digest('hex') + "','hex')";
}
console.log(`-- PRIVATE operator SQL. Check the connected project against the issuer before applying.
insert into private.admin_mfa_windows(issuer,expires_at,verifier,reason)
values ('${issuer}',${expires},${verifier},'${reason}')
returning sequence_id,issuer,expires_at,reason,changed_by,changed_at;`);

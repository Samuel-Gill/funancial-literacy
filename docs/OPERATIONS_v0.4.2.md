# v0.4.2 operator guide

**December 15 correction** — Start with the [protected staging guide](STAGING_v0.4.2.md) for the corrective patch, Vercel target, mail delivery and retry handling. Section 1 below installs the original v0.4.2 release on the earlier baseline. Skip it on an existing v0.4.2 tree.

**Private synthetic staging only.** Nothing in the patch targets a hosted project automatically. Keep the production and staging Supabase projects, Auth email settings, signing material, mailboxes and Vercel environment variables separate. Provision an isolated, access-protected Vercel preview or custom non-production environment. Limit access to approved testers and use a mail sink for synthetic identities. Keep public Auth signup off.

## 1. Apply and verify the code

Use the source state supplied for this release. Preserve your own local settings outside version control. From a clean branch in the application root, with the patch in its parent directory, run the following.

```sh
git status --short
git apply --check ../Funancial_Literacy_v0.4.2_Administrative_Hardening.patch
git apply --index ../Funancial_Literacy_v0.4.2_Administrative_Hardening.patch
git diff --cached --check
git diff --cached --stat
npm ci
npm test
npm run typecheck
npm run lint
npm run build
```

The package and lockfile root versions change to 0.4.2. Dependency versions are unchanged. Use Node 22. Rebuild with the target public configuration before testing the deployed browser MFA client.

## 2. Database order and compatibility

Apply the five historical migrations unmodified, then **202612140001_v042_administrative_hardening.sql**. This single transaction adds the membership revision, scoped directory and workspace functions, private profile history, operator MFA windows, throttles, provisioning requests, indexes and guards. It replaces the central actor and unused-identity checks in place. No migration issues an Auth invitation, enables a staging window, resets a database or deletes evidence.

Before rollout, verify a restorable backup and record migration history. Rehearse on a separate disposable instance. Check that the Auth schema includes users, MFA factors, auth.uid() and auth.jwt(). The pgcrypto extension must be installable in the extensions schema or already installed there. Resolve any alternative extension schema as a reviewed forward migration. Keep the private schema outside the Data API. The database owner needs access to the referenced Auth fields. Preflight as an operator without exporting individual records.

```sql
select extname, extnamespace::regnamespace from pg_extension where extname='pgcrypto';
select count(*) as inconsistent_active_students
from public.memberships m
left join public.enrollments e on e.tenant_id=m.tenant_id and e.student_membership_id=m.id and e.active
left join public.organizations c on c.tenant_id=m.tenant_id and c.id=e.class_id
where m.role='student' and m.active and
  (e.id is null or m.organization_id<>e.class_id or c.kind<>'class' or c.parent_id is distinct from e.school_id);
```

Review inconsistencies before attempting corrections. This release does not guess missing enrollment records, merge learners or fix invalid organization trees. On the explicitly verified **staging** CLI link inspect the migration list and dry run. For an upgraded v0.4.1 database the only new pending file should be the one above. Stop on unexpected drift and reconcile it first.

```sh
npx supabase migration list
npx supabase db push --dry-run
npx supabase db push
```

Verify the new schema before deploying the app. Confirm the existing API still requires MFA at this point.

```sql
select to_regprocedure('public.my_workspaces()'),
       to_regprocedure('public.admin_directory(uuid,text,jsonb)'),
       to_regprocedure('public.admin_finish_account(uuid,uuid)');
select has_function_privilege('anon','public.admin_directory(uuid,text,jsonb)','execute') as expect_false,
       has_function_privilege('authenticated','public.admin_directory(uuid,text,jsonb)','execute') as expect_true,
       has_table_privilege('authenticated','private.admin_mfa_windows','select') as expect_false;
select sequence_id,issuer,expires_at,reason,changed_by,changed_at
from private.admin_mfa_windows order by sequence_id desc limit 1;
```

The last query returns no rows after first installation. A subsequent null or expired deadline means mandatory MFA. If the API has not refreshed its schema cache, check the migration transaction and PostgREST schema reload. Do not expose private tables as a workaround.

## 3. Auth and Vercel configuration

| Variable | Scope and value |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Public URL of this deployment’s own project. Use the exact URL without a trailing slash. |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Public project publishable key. The disposable test stack also supports the local anon JWT. |
| SUPABASE_SECRET_KEY | Server only. Prefer the current Supabase secret key. In local legacy test environments the local elevated JWT can occupy this server slot. Missing key disables Auth creation. Never prefix this name with NEXT_PUBLIC_. |
| SUPABASE_LOCAL_SERVICE_ROLE_KEY | Local seed and integration scripts only. Never put this variable in hosted settings. |
| FL_ENVIRONMENT | Server only. Leave unset normally. Use the exact value `synthetic-staging` only in an approved, protected synthetic environment. |
| FL_STAGING_PROJECT | Server only. Exact 20-character hosted project reference or `local` for the loopback stack. Hosted checks require the standard https://PROJECT_REF.supabase.co URL. Custom domains do not qualify. |
| FL_STUDENT_DOMAIN | Server only. Dedicated school-controlled synthetic inbox domain with aliases. For loopback testing use `test.funancial.invalid`. Never use a public child email address. |
| FL_MFA_KEY | Server only. Fresh 32 random bytes encoded as 64 lowercase hex characters, only for an approved window. |
| FL_MFA_UNTIL | Server only. Exact UTC deadline in YYYY-MM-DDTHH:mm:ssZ format within seven days, only for an approved window. |

Set the public URL and public key at build time and runtime. Scope every secret to the intended project, environment and trusted deployment branch. Do not give fork previews access to these secrets. Keep production environment markers accurate. A Vercel production deployment cannot use the exception. Protect deployment domains and aliases, verify access as a signed-out visitor and never use real educational records. Keep both MFA variables empty to test students with mandatory administrator verification.

Enable Auth email/password sign-in and TOTP enrollment and verification. Set the app Site URL and restrict redirect destinations. In Auth email settings install the **recovery** template in `supabase/templates/recovery.html`. The local CLI config references that file. Hosted templates require separate configuration. Include the provider’s `{{ .Token }}` placeholder for a 6–10 digit code. Set a short OTP lifetime, provider rate limits and an approved private SMTP route. Confirm each test alias goes only to an authorized tester. A shared catch-all mailbox is for isolated synthetic tests only. Do not use it for live accounts.

Deploy the staged code only after reviewing the diff and migration. Use Vercel’s Next.js preset, Node 22, npm ci and npm run build. Confirm Deployment Protection before sharing a preview. Check /api/v1/health for version 0.4.2, then test an authenticated database read. The health endpoint checks the web release only.

Retain any existing administrator bootstrap. For the first operator only, use the verified, one-time bootstrap procedure in [the v0.4 notes](RELEASE_NOTES_v0.4.md#bootstrap-first-district-administrator). Use a dedicated operator account. Leave MFA enabled for bootstrap. All subsequent routine accounts can be created in the application. Platform administrators create an independent district with its first district administrator. They cannot create other platform administrators or browse student records. The local seed provides both starting roles.

## 4. Temporary administrator MFA on synthetic staging

Ordinary administrators cannot configure this from the application. An authorized deployment operator chooses a dedicated synthetic project, records approval and verifies the protection controls above. **The migration alone never enables relaxation.** Use a non-recorded trusted shell. Avoid shell tracing. The utility prints private SQL containing a secret-equivalent verifier. Pipe it directly to the explicitly verified operator connection or handle it in a restricted temporary file. Never paste it into a ticket or CI log. Do not use a public database URL or put connection strings in shell history. The examples assume the operator already selected and verified the staging connection using private psql settings.

1. In the trusted shell, export FL_ENVIRONMENT, FL_STAGING_PROJECT and NEXT_PUBLIC_SUPABASE_URL with the values from the table. Verify the target URL, project reference and psql connection independently. Use the following commands for a two-hour example.

```sh
set +x
export FL_MFA_KEY="$(openssl rand -hex 32)"
export FL_MFA_UNTIL="$(node -p 'new Date(Date.now()+7200000).toISOString().slice(0,19)+"Z"')"
psql -X -c '\conninfo'
```

2. Transfer those **same** values to the protected server environment through the operator’s secure secret-management workflow. Redeploy. An unconfigured database still requires verification. Replace the example ticket with your approval reference. The generator has no database credentials or network behavior.

```sh
node scripts/staging-mfa.mjs enable STAGING-TEST-042 | psql -X -v ON_ERROR_STOP=1
```

3. Verify the returned issuer and deadline. Sign in with a synthetic administrator at AAL1. Expect the staging warning with UTC expiry. A direct call without the server proof must still fail. A teacher, unlinked parent and unrelated administrator must remain denied. Check a privileged create, correction and audit event. Retain enrolled factors.

4. **Restore MFA immediately** at the end of testing. Run the restoration while the project identification variables are still set. Revocation appends a new latest entry and does not require the old key. The latest record supersedes all previous grants even if they have time remaining.

```sh
node scripts/staging-mfa.mjs restore STAGING-END-042 | psql -X -v ON_ERROR_STOP=1
unset FL_MFA_KEY FL_MFA_UNTIL
```

5. Remove both MFA variables from the hosting environment, redeploy and invalidate any stale preview deployments. Keep FL_STUDENT_DOMAIN and project identification only while the synthetic alias workflow is needed. Verify a new AAL1 session reaches the verification screen, the raw API refuses access and an enrolled factor works. The database independently rejects expired windows. Removing server variables alone cannot retire already deployed previews. Restore the database first.

Emergency restoration, from the verified database owner connection, is also possible without the generator. Substitute the authorized project reference, then check the latest record and remove the corresponding server secrets.

```sql
insert into private.admin_mfa_windows(issuer,expires_at,verifier,reason)
values ('https://PROJECT_REF.supabase.co/auth/v1',null,null,'Emergency restore');
```

## 5. Activation, recovery and data retention

The account is created without an administrator-selected password. Supabase issues a recovery code to the mailbox on file. The mailbox owner opens **Activate account or use a recovery code** on the sign-in screen, enters the email or test username, code and a new password of 12–128 characters that also meets Auth policy. Codes expire, are provider-verified and must never be forwarded. Administrators cannot select another destination or see a stored password. An already shared identity, an enrolled user who requires additional MFA recovery or any uncertain ownership goes to central identity support. Follow verified ownership and factor-recovery procedures outside this tenant UI.

| Failure | Recovery |
|---|---|
| Auth unavailable or duplicate identity | Check Account requests, then contact the operator. Do not attach by email, silently create a second identity or disclose another tenant. A separate authorized role for an existing scoped adult starts at that adult’s profile. |
| Provider created a user but the final transaction failed | The original authorized actor can choose Resume setup within 24 hours. The database verifies the request-specific protected metadata, email digest, scope and unused identity again. If scope was lost, restore only after authorization review. |
| Request expired or never created an identity | Review the request and provider records through the trusted operator process. If there is no identity, submit a fresh request. Quarantine any orphan until reconciled by a reviewed forward repair. No automatic deletion. |
| Membership committed, code missing | Verify SMTP, template and provider limits. Select Send account code in the existing profile or platform request. A retry of the original setup does not resend the initial code. |
| Concurrent edit or duplicate membership | Reload the current record, compare history, and reapply an authorized correction only if still necessary. Check inactive memberships before adding another role. |
| Lost access or erroneous placement | Deactivate the affected membership, preserve evidence and record the review. Correct placement in place if appropriate. Reactivation does not restore family access. Reverify each relationship. |

Treat snapshots, roster receipts, account metadata, email digests and history as restricted data. Use short, non-sensitive reasons. Define and approve retention, legal hold, deletion and archival procedures before a real pilot. No automatic purge is shipped. Never put codes, full request payloads, grades or personal information in logs.

## 6. Rollback and recovery

Before rollout keep a known-good app revision, a database recovery point, Auth configuration records and the prior email template. If verification fails, close the MFA window first, freeze administrative writes, remove the new elevated environment key, and redeploy the previous reviewed app revision with its original settings. Leave the additive schema and records in place. Older admin routes still use the updated actor checks and final-administrator guard. Reconcile in-flight requests and newly created users before restoring mail delivery or writes. Do not reset hosted databases, delete accounts or remove enrollment history. Repair database faults through an audited forward migration. Use a rehearsed backup restore into isolation first for any data loss, and review the impact on Auth and learning history before considering a cutover.

## Provider documentation reviewed

[Supabase Auth creation](https://supabase.com/docs/reference/javascript/auth-admin-createuser) · [API keys](https://supabase.com/docs/guides/getting-started/api-keys) · [Recovery](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail) · [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [MFA](https://supabase.com/docs/guides/auth/auth-mfa) · [Supabase CLI](https://supabase.com/docs/reference/cli/supabase-db-push) · [Next.js authentication](https://nextjs.org/docs/app/guides/authentication) · [Vercel environments](https://vercel.com/docs/environment-variables) · [Deployment Protection](https://vercel.com/docs/deployment-protection)

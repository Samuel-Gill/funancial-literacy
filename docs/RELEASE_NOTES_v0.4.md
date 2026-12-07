# v0.4 — administrative management (staging)

Base: v0.1 + v0.1.1 + v0.2 + v0.2.1 + v0.3. No new npm dependencies. Migration is additive; no user records are deleted. Health endpoint reports 0.4.0. Existing assignments, themes and branding are unchanged.

## Deployment

1. Start with a clean git working tree. `git apply --check <patch>` then `git apply <patch>`. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` separately. Do not deploy if any fails.
2. On a disposable local Supabase instance, apply migrations (`npx supabase db reset` LOCAL ONLY), seed (`npm run seed:local`), run `npm run test:access`, `node --env-file=.env.local scripts/test-local-assignments.mjs`, and `node --env-file=.env.local scripts/test-local-administration.mjs`. Use local Supabase URL and service key for the test scripts, never hosted credentials. Ensure TOTP enrollment and verification are enabled in Auth configuration. Existing tests should pass before proceeding.
3. Verify the CLI target is staging, then `npx supabase db push --dry-run` and `npx supabase db push`. Pending migration: `202612070001_v04_administration.sql`. Never reset a hosted database. Verify all six public admin RPCs exist. Commit only source, migration, tests and docs; push to Vercel.
4. In Supabase Authentication create separate, confirmed synthetic admin accounts. Copy their UUIDs. No new environment variables or privileged keys in Vercel.

## Bootstrap first district administrator

As the trusted Supabase database operator only, use SQL Editor to inspect `select id,tenant_id,name,kind from public.organizations where kind in ('district','school');` and `select id,email from auth.users;`. Reconcile identity with district authority out of band. Use an unused Auth account. Run the following once with the correct UUIDs (both must be from your staging project):

```sql
insert into public.memberships(tenant_id,user_id,organization_id,role)
select o.tenant_id, 'AUTH_USER_UUID'::uuid, o.id, 'district_admin'
from public.organizations o
where o.id='DISTRICT_ORGANIZATION_UUID'::uuid and o.kind='district'
  and exists(select 1 from auth.users u where u.id='AUTH_USER_UUID'::uuid and u.email_confirmed_at is not null)
  and not exists(select 1 from public.memberships m where m.user_id='AUTH_USER_UUID'::uuid);
```

Check exactly one row was inserted. For a standalone school use `school_admin` and `o.kind='school'`. For a trusted platform operator use a separate dedicated confirmed account and `platform_admin` at an existing operator-controlled district organization, not an ordinary district account. The platform role permits new independent district provisioning but has no global learner browsing. Initial platform and district memberships are deliberate operator-only bootstrap; no self-promotion. Record the reason and authorizer in your operational audit record. Do not grant platform_admin to school staff.

## First login

Sign in and open the administrator workspace. Choose Load authenticator options, Set up authenticator, add the time-based setup key to an authenticator app and enter its current six-digit code. On later sign-ins load options and verify the existing factor. MFA is enforced in the database RPCs (AAL2 plus existing verified factor); the UI also checks session assurance. No MFA secrets are stored in app tables. If interrupted enrollment or lost authenticator, use a reviewed Supabase Auth recovery procedure; do not turn off MFA. No email sending, Auth password creation or reset UI is included.

## Workflows

- District admin: create schools under the assigned district, classrooms under those schools, and provision school admins, teachers, students or parents within scope. School admin: create classrooms in their assigned school and provision teacher/student/parent memberships only.
- Provisioning requires a confirmed, non-banned Auth UUID with no existing memberships (including inactive). Create the account first in Supabase Auth. The portal cannot discover arbitrary users, match by name, merge accounts or grant platform/district roles through roster input. Select an organization, role, display name, grade and term (grade/term for students only). Preview then explicitly confirm. Student membership, enrollment and profile are inserted transactionally. CSV input accepts quoted fields and up to 100 rows per atomic batch; duplicates and invalid rows reject the entire batch. Preview is advisory; every row is revalidated on apply. Retrying the same request payload is idempotent. CSV column order is `user_id,organization_id,role,display_name,grade,term`. Example (replace UUIDs): `AUTH_UUID,CLASS_UUID,student,Money Explorer,1,2026-2027`. No implicit identity reconciliation or destructive sync.
- Roster: 100 memberships per page, 500 organizations and guardian links shown. Activate/deactivate authorized accounts; student reactivation requires a matching active enrollment. Deactivation revokes associated guardian links, and reactivation does not restore them. No deletion or transfer of records.
- Guardian access: verify relationship against authorized school records first. Enter explicit membership UUIDs (not Auth UUIDs), with suggestions from the current page. Link active parent and student in same school or revoke existing access. Existing v0.3 parent authorization checks apply immediately on subsequent requests.
- Platform admin: create new tenant/district with a confirmed previously unassigned Auth user as first district administrator. Does not grant platform operator student access in new tenant. No tenant deletion or unrestricted global browsing.

## Known limitations and release gates

This is not a production-ready release. Auth user creation, invitations, email delivery, password recovery, transfers, rollover, group rostering, OneRoster, program/network hierarchy, bulk deactivation, advanced reporting, global tenant listing, full audit review interface, license administration and real student onboarding remain out of scope. Current administrative scope uses district > school > class (or standalone school > class); no nested networks. CSV is a bounded additive import, not a SIS synchronization. For large rosters add server-side filters, organization pagination and import job infrastructure. UUIDs must be verified by an authorized operator, and school guardian evidence is checked by that operator outside this app. The existing role checks outside the new admin RPCs are unchanged. Database integration, concurrent-operation tests, MFA/browser checks and independent privacy/security review remain release gates. Receipt data requires a documented retention policy before production. No real student records yet.

Rollback: revert only the v0.4 application commit if necessary; retain the additive schema and existing data. New admin changes persist; review them with the authorized operator. Do not drop tables or reset staging to roll back UI. Follow forward-fix migration procedures for database issues.

# Funancial Literacy v0.4.2

**Make it Make Cents!** · Turning Challenges into Change!

This is a private, synthetic staging release. A district administrator can create a school and classrooms, invite a school administrator, correct an enrollment and manage family access. Teachers can assign 42 Grade 1 workbook-based activities organized into five interactive lesson paths. Grades 2–5 have enrollment support only. The learner’s Money Map, scoring, review and family visibility continue to use server-checked enrollment and relationship rules.

## Start with the release documents

Read the [corrective patch and protected staging guide](docs/STAGING_v0.4.2.md) first for the December 15 revision. It supersedes earlier activation status and hosted setup guidance.

- [Release notes and remaining work](docs/RELEASE_NOTES_v0.4.2.md)
- [Operator instructions, migration, activation mail, optional staging MFA and recovery](docs/OPERATIONS_v0.4.2.md)
- [Baseline audit and security review](docs/AUDIT_v0.4.2.md)
- [Test results and acceptance guide](docs/QA_v0.4.2.md)
- [Architecture](docs/ARCHITECTURE.md) and [requirements traceability](docs/TRACEABILITY.md)

## Local setup

Use Node.js 22, npm, Docker and the Supabase CLI. No linked environment is required. Start a fresh disposable local stack from this directory. Keep personal information, hosted keys and real mail out of local testing.

```sh
npm ci
npx supabase start
npx supabase status
cp .env.example .env.local
```

Set the local URL and publishable key in the copy. Supply the local elevated key to the **seed script only** through `SUPABASE_LOCAL_SERVICE_ROLE_KEY`. Set `SUPABASE_SECRET_KEY` separately on the server to test in-app Auth creation. See the operator guide for configuration and the test email inbox. Leave the MFA exception variables empty for normal verification.

```sh
npm run seed:local
npm test
npm run typecheck
npm run lint
npm run build
npm run dev
```

Open http://localhost:3000/login. The disposable seed creates `district_admin`, `platform_admin`, `student`, `teacher`, `parent` and `other` at `@funancial.invalid`. The seed-only synthetic password is `LocalOnly-Funancial-2026!`. Never reuse it outside the disposable local stack. The seed is a fixture initializer and can re-enable fixture memberships. Use a new database for each integration run.

## Correct a placement

Open **Student enrollments**, choose a learner and verify school, class and term. In **Correct student enrollment** select Grade 1, give a short reason, check the confirmation and save. The teacher can now select that learner in **Create assignment**. A classroom move is separate. Complete outstanding work before a move. Use the review process in the operator guide for school transfers or annual promotion.

## Project boundaries

- Next.js App Router and strict TypeScript under `src/`. The server checks Supabase Auth and current database membership on protected requests.
- SQL in `supabase/migrations/` owns enrollment, assignment access and history. Apply in order and keep all previously applied migrations unchanged.
- `src/lib/admin/provision.ts` limits the secret key to creating an Auth identity. Authorization, enrollment, audit and recovery destinations use caller-scoped RPCs.
- Official assets are in `public/brand/`. Workbook answer keys stay in server-imported source content. The offline worker caches only the public fallback. No private sync, mastery grades or Change awards are enabled.
- Answer-bearing lesson and activity definitions live in `src/content/` and are imported by server components. The browser receives only the activity fields it needs. The original PRD, workbook and master prompt are retained in `docs/`. Earlier release notes describe their historical builds. Use `docs/RELEASE_v0.5.0.md` for this release and preserve the synthetic staging boundaries.

Do not use real learner data until the operational, security, privacy, accessibility and educator review gates are met.

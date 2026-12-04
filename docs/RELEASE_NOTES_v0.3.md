# v0.3 — Instructional management (staging)

Baseline: original v0.1 + login hotfix v0.1.1 + v0.2 + corrective v0.2.1. Preserve branding, authentication, practice history, and preferences.

## Working slice
Teacher dashboard links to teaching tools; teaching workspace offers navigation, Grade 1 roster search, individual learner recent response history, 17-item activity library, assignment creation for class or one learner, paged per-learner assignment list, submitted-work queue, review and revision with feedback. Student My Tasks displays assigned work, online submission, score and teacher feedback; parents can see linked-child assignment status, scores and only explicitly shared feedback. All writes use authenticated RPCs, private tables, tenant/current-enrollment checks, row locks and immutable round records. Assigned answers also count in the existing practice summary; no mastery or rewards. The review action does not overwrite grades. Due dates are reminders; late work is accepted. Teacher access is limited to assignments created under their current class membership. A class assignment snapshots current eligible Grade 1 students (maximum 100); transfers or deactivation hide access until policy is defined. Group assignments, drafts/autosave, assignment editing/cancellation, teacher reassignment, term-wide history, messaging, mastery, offline submissions, school admin, and exports are not implemented. Activity answers are public practice content by design in the inherited workbook JSON, not secure assessments. Never use this as a high-stakes assessment or with real students until reviewed.

## Deploy
1. Save patch outside repository or do not commit the patch itself. Confirm `git status` clean, and apply `git apply --check /path/to/patch` then `git apply /path/to/patch`.
2. Confirm migration `supabase/migrations/202612040002_v03_assignments.sql`, new `src/app/learning/` and `scripts/test-local-assignments.mjs` are present.
3. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Use the existing dependency lockfile, no new dependencies.
4. Test against disposable local Supabase with all migrations, synthetic seed and `.env.local` pointing only at local Supabase. Run `npm run test:access` and `node --env-file=.env.local scripts/test-local-assignments.mjs`. Never reset a linked remote database. Restore staging `.env.local` after local tests.
5. Confirm CLI linked to the staging project. Run `npx supabase db push --dry-run`, verify only expected migration is pending, then `npx supabase db push --remote`.
6. Commit `src supabase scripts tests docs` (never .env.local) and push to staging branch/main. Vercel deploys; test all roles. Health endpoint version 0.3.0; package version deliberately unchanged to avoid conflict with existing lockfile.

## Manual acceptance
Teacher: create an assignment for Money Explorer 1 with Penny Parade and Needs Help Us; use class or individual selector. Student: My Tasks, open it, answer and submit. Teacher: Review work, open submission, inspect answers, return for another try without sharing parent feedback. Student: submit revision; teacher: mark reviewed and opt into parent sharing. Parent: open child's assignment and verify only shared feedback appears. Repeat with unlinked synthetic account; direct recipient URL must not show another student's assignment. Verify original Money Map and settings remain usable.

## Verification limitations
Static tests and patch application are checked in the packaging environment. Full Next.js dependency installation, browser end-to-end tests and live PostgreSQL migration/RPC tests must pass locally before use. The SQL migration is additive; if code deployment is rolled back, leave the new tables intact. No schema reset or changes to existing account records are needed.

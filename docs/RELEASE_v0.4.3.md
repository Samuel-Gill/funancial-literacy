# Funancial Literacy v0.4.3 — Family workspace

This release makes authorized family access easier to understand across school memberships. A parent-only account now opens one family dashboard that groups linked children, progress counts, and recent assignments under each school. A parent with another active role chooses between the family dashboard and that other workspace. Each school’s guardian relationship remains independently controlled.

A teacher-shared assignment review can be opened from the family dashboard. The page shows submission status and teacher feedback returned by the existing caller-scoped `learning_assignment_detail` RPC. It does not render submission evidence or private teacher comments. Invalid, revoked, and unavailable assignments have a separate state. School errors, an empty guardian relationship, and a school with no assignments are also shown separately.

The school administrator’s parent profile now displays authorized-scope memberships matching the email as a navigation aid, plus guardian links and their authorization status. Email matching does not grant access or create a guardian link. Existing admin functions and database checks remain responsible for those changes.

## Deployment

1. Apply the patch to the clean source baseline identified in `v0.4.3-baseline.json`.
2. Run `npm ci` with Node 22, then `npm run typecheck`, `npm test`, `npm run lint`, and `npm run build`.
3. No new environment variables, dependency versions, or database migrations are introduced.
4. Deploy to protected Preview and verify with synthetic parent memberships in each school. Check one parent linked to children in two schools, one membership without a child link, a teacher-shared review, an unshared/private review, revoked guardian access, and a workspace with another active adult role.
5. Preserve admin MFA. No production deployment is included in this patch.

## Verification performed for this source

- Node 22.24.0 typecheck, unit tests, lint, and Next production build: **passed** (the final run is recorded in `TEST_REPORT_v0.4.3.md`).
- Production Next server with local mocked Supabase HTTP responses: **12 family routing/rendering cases passed**. These fixtures exercise multiple parent memberships, grouping, safe assignment detail display, invalid/revoked assignment states, school failures, empty assignments, and the mixed-role chooser. Mock responses do not test Supabase Auth, RLS, database procedures, or actual teacher/guardian settings.
- Authenticated browser and physical-device checks: **not completed**. The installed Chromium command could not start because its browser executable is absent. An attempt to obtain the matching browser was denied by the environment’s download proxy. The existing optional `scripts/test-responsive-layout.py` requires a working Chromium installation.
- Hosted Supabase, SMTP delivery, and Vercel preview protection: **not tested**.

## Source reference

The original uploaded ZIP remains the reference. Its SHA-256 is recorded in `v0.4.3-baseline.json`. The working source intentionally omits local environment files, dependency folders, generated build output, repository metadata, and macOS archive metadata. Keep the original ZIP private; do not upload its local environment file.

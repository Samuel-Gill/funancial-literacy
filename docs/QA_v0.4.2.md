# v0.4.2 verification and manual acceptance

## Execution record

Local checks used synthetic accounts exclusively. The source ZIP contained macOS dependencies, a local environment file and build caches. These were excluded. A lockfile install supplied Linux dependencies. The initial baseline build used the available Node 24 runtime and reported the package engine mismatch. Release checks use Node 22.24.0 with Next.js 16.5.0, React 19.3.1 and Supabase JS 2.120.0.

For authenticated checks the local harness ran PostgreSQL 17.12, Supabase Auth 2.199.0 and PostgREST 14.5. A loopback reverse proxy routed the Auth and REST requests and a private local SMTP capture supplied one-time codes. The stack used ephemeral local JWT keys, a local role and grant bootstrap and the actual Auth schema migrations. This was a component-level local stack, separate from a full Supabase CLI installation, managed gateway or hosted project. Playwright used headless Chromium 158 against the application’s production build. No real account or external deployment was used.

| Check | Original source | v0.4.2 result |
|---|---|---|
| Unit and static suite | 18 passed | 24 passed |
| TypeScript, ESLint and Next production build | Passed. Node engine warning on initial dependency install | Passed on Node 22 |
| Disposable database installation | Five historical migrations passed | All six migrations applied in order |
| Populated upgrade | Synthetic historical evidence from baseline runs retained | Compared row counts and ordered row-content digests across all 17 original public and private application tables. All existing values matched, excluding the newly added revision field. |
| Original access, assignment and administration scripts | All three passed on clean baseline fixtures | Passed including replay, CSV scope/atomicity, TOTP, family redaction and revocation |
| Supplemental responsive fixtures | 21 combinations passed | 21 combinations passed for 10 table fixtures, forms, ten-frame and menu |
| Lifecycle API tests | Capability absent | Passed. Same and different schools, different tenants, stale and concurrent revisions, partial provisioning, duplicate identity, last administrator, archived work, all 17 activities and rate limiting |
| Administrator policy | AAL1 denied and verified factor accepted in original script | Passed. Mandatory, approved, restored, expired and mismatched issuer. Missing/incorrect proof and unauthorized callers rejected |
| Required-MFA browser | Not run on baseline | Passed TOTP setup, verification, later challenge, unavailable creation with missing secret and accessible user directory |
| Authenticated browser scenario | Not run on baseline | Passed. District through family, activation through test inbox, correction, all 17 practice activities, review rounds, unrelated teacher/parent denied, workspace preference and revocation, icons, health and offline fallback |
| Authenticated layout checks | Not run on baseline | 70 checks across 10 authenticated views or appearance states and seven widths. Includes keyboard Escape and return of focus to the confirmation trigger. |
| Managed infrastructure and devices | Not run | Hosted delivery, real Vercel deployment protection, managed Supabase key exchange, iOS Safari, Android Chrome, physical tablets and Chromebooks, assistive technologies, explicit browser zoom review, production scale, backup restoration and independent security testing remain open |

### Failures and corrections during development

- The default Chromium launcher lacked a browser binary. A separate headless build and writable temporary directory enabled the browser runs. Docker and the Supabase CLI were unavailable. Local tests used the independent components identified above.
- Passwordless sign-in for a new unconfirmed account was incompatible with the disabled-signup test configuration. The application uses a Supabase recovery code flow, verified through the local inbox with signup still disabled.
- A database variable initially collided with the academic term column. A later expanded fixture revealed a slow audit join. Both were corrected. In one small local comparison the first audit query changed from 3,362 ms to 41 ms. This is diagnostic evidence only.
- Earlier browser selectors could act on the preceding route while navigation completed. Final assertions wait for the intended page and use the review list. Source-based responsive checks now tolerate formatter whitespace and follow the extracted confirmation component.
- Repeating the original administration test on the populated fixture initially found the same synthetic display name from the first run. A unique run suffix preserves the original assertions and fixes the test dependency. The repeat passed.

## Reproduction

Work only on a new, disposable local stack with the operator guide settings and public signup disabled. Never use a hosted project key in test configuration. The amended seed adds dedicated local platform and district administrators.

```sh
npm ci
npm test
npm run typecheck
npm run lint
npm run build
npm run seed:local
npm run test:access
node --env-file=.env.local scripts/test-local-assignments.mjs
node --env-file=.env.local scripts/test-local-administration.mjs
python scripts/test-responsive-layout.py
```

For the Python checks install Playwright in an isolated environment and provide Chromium using Playwright or CHROMIUM_PATH. The responsive script uses synthetic markup and does not sign in. For authenticated runs start the production server on 127.0.0.1 port 3000, point the stack at 127.0.0.1 port 54321 and export the test environment to the shell. The browser tests require the loopback settings and the synthetic local admin seed. Run the following on disposable instances only.

1. With the MFA window absent, use `node scripts/test-local-policy.mjs required`. For the required-MFA browser run, remove SUPABASE_SECRET_KEY from both the app and test process, set FL_STAGING_PROJECT to local and use a fresh seed with no district factor. Run `python scripts/test-local-mfa.py`. It enrolls a factor and does not persist the secret. Dispose of this isolated fixture afterward.
2. On a fresh seed, configure the protected local window from the operator guide. Use `node scripts/test-local-policy.mjs relaxed`, then `node scripts/test-local-lifecycle.mjs`. Run `node scripts/test-local-policy.mjs required` after restoration. For an expiry check set a short local deadline, wait until it passes and run `node scripts/test-local-policy.mjs expired` while retaining the test values in the shell. A wrong issuer must deny access even with a matching window and key.
3. Run `python scripts/test-local-browser.py` with the local window enabled, the app secret configured, FL_STUDENT_DOMAIN set to test.funancial.invalid and FL_TEST_MAIL_DIR pointing to the private **local test inbox**. The automation expects a loopback SMTP sink that writes each message as UTF-8 to a file named by recipient address with the text “Verification code” followed by the digits. Keep the inbox outside the repository, restrict access to the operator and dispose of it after tests. A standard CLI inbox without that file adapter requires the manual steps below. The automated run also checks the production-only worker, so use npm run start after the build.
4. Restore mandatory verification. Re-run clean-reconstruction tests on every distributable patch. The release manifest and checksum accompany the downloadable files.

## Manual acceptance guide

Use two districts, two schools in a district, two classrooms, separate synthetic mailboxes and unrelated family and teacher accounts. Keep personal details out of the reason and feedback fields.

| Step | Action and expected result |
|---|---|
| 1 | Sign in as a single-membership district administrator. Expect direct administration with role, scope and either the verification challenge or an approved staging warning. Verify sign-out invalidates the session. |
| 2 | Create a school, then its classroom using the named selectors. Change the school in a user form and confirm the previous classroom disappears. Check the scoped metrics and activity list. |
| 3 | Select Create user, choose School administrator, enter an approved test mailbox and confirm. In a separate session use the inbox code and set a password. Check that no password or activation code appears in the admin view. |
| 4 | Sign in as the school administrator. Create a teacher, a student with a synthetic username in Grade 5, and later a parent. Activate each in its own session. Check that district and platform roles cannot be granted. |
| 5 | As teacher, check the Grade 5 learner’s roster entry. Verify Grade 1 assignment creation cannot select them. As school administrator open Student enrollments and correct grade to 1, name and term. Enter a reason and use the confirmation dialog. Check unchanged membership and enrollment identifiers and both history snapshots. |
| 6 | In Guardian access choose the school and filter by parent and student names. Authorize only after verification. Confirm the linked child appears for the correct family. |
| 7 | As teacher find the learner, inspect practice history and the activity library. Assign Penny Parade and Needs Help Us with instructions and a date. Separately create a classroom assignment and verify that only eligible Grade 1 recipients are included. |
| 8 | As student check the Money Map, try all 17 activities, then submit the assignment. As teacher open Review work, request a revision and keep the note private. As student review the note and resubmit. As teacher approve and share the second comment. |
| 9 | As linked parent verify both rounds and only the shared feedback. Open the same work as an unrelated parent and teacher and verify denial. Revoke the guardian and check immediate denial on a fresh request. |
| 10 | Try a move with unfinished work, then after all work is reviewed. The first attempt must fail. After the move verify the old teacher no longer sees the learner and the new teacher cannot read the old assignment. Audit and evidence must remain. |
| 11 | Assign another permitted role to a confirmed adult. Test selection, remembered login, switching and revocation fallback. Deactivate and reactivate a membership. Verify guardian links stay revoked. Test the final school administrator guard. |
| 12 | Preview CSV using confirmed, unassigned synthetic accounts. Test a duplicate identity, invalid grade, another school’s class and malformed quoting. Confirm no partial write. Apply a valid batch twice with the same request to verify replay behavior. |
| 13 | Test a duplicate mailbox, interrupted creation, expired code and an account with multiple roles. No automatic identity association or administrator-controlled password reset should occur. Switch the staging policy off and verify the factor challenge before privileged work. |
| 14 | Repeat core steps at 320, 375, 390, 430, 768, 1024 and 1440 CSS px. Check long names, option refresh, keyboard-only navigation, Escape, restored focus, visible errors, larger text, dark mode, contrast, motion, zoom and screen-reader announcements. Check the offline page after visiting once online. |

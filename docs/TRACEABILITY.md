# Requirements coverage and phase gates

Source priority: supplied PRD for functional scope; master prompt for architecture; Grade 1 workbook for supplementary practice. No material contradictions requiring a scope change identified in this initial slice. Full per-requirement mapping remains a Phase 0 task.

| Source areas | Initial implementation | Remaining gate |
|---|---|---|
| PRD 3–6, prompt 7–9 | Tenant, membership, organizations, enrollment, guardian link, auth sign-in, restricted database grants | Run local tests; MFA, login adapters, CSV, lifecycle, provisioning and audit |
| PRD 7–10, prompt 13–15 | 17 versioned public draft Grade 1 practice questions | Content CMS, assignment/attempt engine, Budget Bay, assessments, teacher rubric, full curriculum |
| PRD 11–12, prompt 16–17 | Practice response and counts only | Versioned mastery, confidence, alerts, intervention and game levels |
| PRD 13–14, prompt 18–21 | No reward or avatar transactions yet | Atomic ledger, inventory, achievements, avatar renderer, concurrency tests |
| PRD 15–18, prompt 10–11, 27 | Student map and separate adult workspace; scoped teacher/parent practice counts | Full educator/family/district/admin functionality |
| PRD 19–22, prompt 22,25–28 | Initial private practice content and two RPCs | Publishing, API contracts, queues, reporting, notifications |
| PRD 23–25, prompt 23–24,29–42 | RLS draft, theme contrast tests, offline public fallback and basic security headers | Full privacy/security/accessibility audit, offline sync, operational readiness |
| Prompt 12 | Theme settings and replaceable registry | System appearance, accents, branding policy, multilingual settings |
| PRD 26–33, prompt 43–48 | Foundation and documentation, local commands, synthetic practice | Complete vertical slice and phase gate reviews |

## Workbook mapping
The v0.4.3 baseline stored the original 17 items in `public/content/grade1-practice-v1.json`. v0.5 moves answer-bearing activity definitions to `src/content/grade1-practice-v1.json` so the browser cannot fetch the answer catalog as a public static file. Draft workbook codes remain supplied labels, not verified official mappings. Open-response, drawing and roleplay items require accessible teacher-reviewed rubric workflows, not automatic correctness claims.

## Tests / evidence
- `node --test tests/*.test.mjs` executed: five tests passed (palette token contrast, theme fallback, item data integrity, seed presence, worker cache policy). These are narrow unit/static checks, not a WCAG or security certification.
- npm registry lookup failed with EAI_AGAIN DNS error; dependencies not installed. Next.js build, TypeScript, lint, browser tests and full accessibility checks not executed.
- Docker, Supabase CLI and psql not available; migrations and local integration suite not executed. Do not use real student data until executed and reviewed.
- Production deployment not performed. No URL or credentials generated.

## Current v0.4.2 mapping

The foundation results above record their original verification date and scope. Use the current [QA register](QA_v0.4.2.md) and [audit](AUDIT_v0.4.2.md) for release decisions.

| Release brief and governing areas | Implementation | Evidence or remaining gate |
|---|---|---|
| A, L · PRD 23–25 and 29–33 | Baseline reconstruction, grants and UI review | Audit register, baseline vs release commands and clean patch checks |
| B, C · PRD 3–6, 18 | Admin directory, profile editor, membership revision, enrollment and private.profile_changes | Local lifecycle and browser tests, cross-school transfers require review |
| D · PRD 5, master 9, 29 | Server-only Auth, request marker, idempotent finalizer, provider code activation | Local full workflow, interruption, revocation and duplicate tests. Hosted delivery pending |
| E, F · PRD 3–5 | Server-side selectors, filters and pagination, guardian RPC, additional adult roles, legacy CSV | Administration, lifecycle and browser tests. Bulk identity creation deferred |
| G, H · master 10–12, 31 | Verified role header, admin shell, theme-aware responsive tables, dialogs | Chromium layouts and keyboard cancellation. Device, screen-reader and zoom review outstanding |
| I, J · master 9, 39–41 | Workspace routing, scoped preference, central MFA policy, operator-only windows | Unit tests, direct RPC policies, authenticated browser tests and TOTP |
| K, L · PRD 7–10, 15–17 | Existing Money Map, teacher tools, assignments, private rounds, shared feedback, public fallback | Local practice, assignments, family isolation and browser checks. No new curricula or private offline cache |
| Delivery · master 45–48 | Package, health, versioned migration, operations, reversible code patch | Release manifest and independent reconstruction. No deployment or production certification |


## v0.5.0 learning slice

| Workbook scope | Implementation | Remaining gate |
|---|---|---|
| Grade 1 pages 3–49; existing 17 items plus new workbook exercises | Five guided lesson paths, number stepper and selectable coin/bill manipulatives; 42 versioned practice activities can be used in the learner Money Map and teacher assignments | Educator review of wording and supplied standards labels, live database migration on isolated local Supabase, authenticated device/browser acceptance |

New practice IDs are inserted by the additive v0.5 migration. Existing item IDs, version 1 answers, and historical responses are preserved. Numeric/manipulative answers remain server-checked against the private practice-item response set; exercise controls are presentation only. The lesson framework shows launch, teaching points, worked model, practice and reflection, but does not claim lesson completion or mastery. Activities remain draft workbook practice. No private responses are stored offline.

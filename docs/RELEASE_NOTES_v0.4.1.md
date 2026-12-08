# v0.4.1 — Responsive layout hotfix

## Scope
This patch is based on the original v0.1 archive plus the v0.1.1, v0.2, v0.2.1, v0.3 and v0.4 patches. It changes presentation only (plus the health endpoint version and public offline cache version). No database migrations, account changes, privileges, authentication changes, or new npm packages are required. Existing server actions, confirmation requirements, data queries, preferences and branding are preserved.

## Source audit
- Administration: organization table, roster, CSV preview, guardian links, provisioning forms, MFA and long IDs.
- Teacher and parent dashboards: roster, skill activity table, linked-child progress.
- Learning workspace: student search, response history, review evidence, assignment list and create/submit/review forms.
- Student dashboard, practice and task forms: flexible cards, full-width touch controls, ten-frame sizing.
- Shared shell, login, workspace chooser, landing, error and appearance screens: compact mobile disclosure, nonsticky header at narrow widths, fluid spacing, flexible inputs, readable labels, dark/contrast theme surfaces.
- Public offline fallback: responsive spacing and touch target. No authenticated caching enabled.

## Layout choices
All 10 tables use the same responsive pattern: accessible column headers and cell labels, cards when the containing table region is 48rem wide or narrower, single-column labels below 25rem, desktop tables otherwise. Older browsers lacking container queries retain an independently scrollable table. Long identifiers wrap without shrinking nearby controls. Confirmation fields still must be checked. On narrow viewports the shared workspace menu can be opened and closed, and closes on link selection or Escape; desktop links remain visible. Admin/learning side navigation is a responsive grid on smaller screens.

## Apply
From a clean v0.4 working tree, run `git apply --check /path/to/Funancial_Literacy_v0.4.1_Mobile_Responsive.patch`, then `git apply /path/to/Funancial_Literacy_v0.4.1_Mobile_Responsive.patch`. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`. Stage the changed source, tests, scripts, public assets, AGENTS.md and docs; commit and push. Vercel redeploys. No Supabase commands required. Health reports 0.4.1. If necessary, revert the commit and redeploy; no database rollback needed.

## Verification
The source-only test suite covers matching headers and cell labels in all 10 tables, responsive CSS, shared menu wiring and required confirmations. The optional `scripts/test-responsive-layout.py` requires Python Playwright and a Chromium browser. It builds synthetic HTML fixtures from the source table header names and applies the actual stylesheet; it checks no page-level overflow, mobile card layouts, control sizing, ten-frame layout and disclosure CSS at 320, 375, 390, 430, 768, 1024 and 1440 CSS px with professional, dark/larger-text and high-contrast/larger-text settings. Use `python -m pip install playwright` and `python -m playwright install chromium` in an isolated development environment, then `python scripts/test-responsive-layout.py`. Set `CHROMIUM_PATH` for an existing executable. The fixture menu uses a test-only toggle rather than the real React component; no authentication or Supabase data is accessed. It is not a live integration test.

## Post-deployment acceptance
Test with synthetic accounts on iPhone Safari (including installed PWA if used), Android Chrome, tablet and desktop. Verify both portrait/landscape, larger text, dark/high contrast, zoom and keyboard navigation. Confirm admin school/class cards and UUIDs, roster deactivation/reactivation, guardian revocation, CSV preview/apply, MFA, teacher search/create/review, student My Tasks and practice, parent progress, appearance and sign-out. Ensure no page-wide horizontal scrolling, clipped controls, or obscured section destinations. Verify that destructive actions still require confirmation. If using an older browser with scrollable tables, verify the table region can be scrolled without moving the whole page. Native iOS date/select and VoiceOver behavior require real-device testing. Full Next.js typecheck/build, Safari and authenticated browser workflows were not run in the patch-authoring environment.

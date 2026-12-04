# Funancial Literacy v0.2

## Highlights

- Integrated approved Funancial Literacy brand assets, mascot and favicon set.
- Upgraded the landing page and workspace selection experience to use the official visual identity.
- Added a dedicated branded student dashboard with progress and goal messaging.
- Added dedicated teacher and parent portal experiences.
- Replaced learner UUIDs in adult views with readable learner display names.
- Added Supabase migration `202612040001_v02_portals.sql` for learner profiles and role-specific dashboard RPCs.

## Deployment notes

1. Apply the patch.
2. Run the new Supabase migration with `npx supabase db push --remote`.
3. Commit and push to GitHub.
4. Let Vercel redeploy automatically.

## Scope notes

This version does **not** yet add:

- full assignment workflows
- report downloads
- messaging
- avatar economy
- mastery engine
- hybrid offline synchronization

Those remain planned for later releases.

## Supplemental patch v0.2.1

The original v0.2 patch omitted untracked new files. This supplemental patch
restores all ten omitted files and fixes the student workbook page field
(`page`, not `workbook_page`). It also hides the practice launch for learners
without active Grade 1 enrollment and clarifies suggested teaching actions.
Apply only after the original v0.2 patch, then typecheck, build, and test before
pushing the additive migration to the linked staging database. Existing
profiles, responses, and authentication records are not deleted or reset.
The new names are synthetic placeholders for existing active student memberships.
Database execution and full dependency-based build must be verified locally.

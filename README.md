# Funancial Literacy — development foundation v0.1

Make it Make Cents! · Turning Challenges into Change!

**Local/synthetic development only. Not a production release.** This package contains Phase 0 architecture documentation, a partial Phase 1 foundation, and a small Grade 1 practice slice. It does not yet implement the full 48-section master specification. No deployment or cloud accounts were created.

## Start locally

Prerequisites: Node.js 22, npm, Docker, and a supported Supabase CLI. Check current compatibility with the official Next.js and Supabase documentation before installing. The package manifest uses major-version ranges because registry access was unavailable during authoring; `npm install` must generate a lockfile, which should be committed after review. Never deploy unreviewed dependencies.

```sh
npm install
npx supabase start
npx supabase db reset # LOCAL development database only; resets local data
cp .env.example .env.local
npx supabase status
```

Copy the local project URL and publishable/anon key into `.env.local`. Copy the local service-role key into `SUPABASE_LOCAL_SERVICE_ROLE_KEY` only for the synthetic seed script. The web application does not need the service-role key. Never commit `.env.local`, use real student records, or reuse the synthetic password in a live environment.

```sh
npm run seed:local
npm test
npm run typecheck
npm run lint
npm run build
npm run dev
```

Visit http://localhost:3000. Synthetic account emails: `student@funancial.invalid`, `teacher@funancial.invalid`, `parent@funancial.invalid`, `other@funancial.invalid`. All use the local-only password printed by the seed script. The first three belong to one demo tenant; the last belongs to a different tenant. Sign in, choose the workspace, then open Appearance or the Grade 1 Money Map. Teacher and parent practice summaries should change after the student records an answer. Counts are participation and eventual correctness, not academic mastery.

Run the local adversarial integration checks after seeding:

```sh
node --env-file=.env.local scripts/test-local-access.mjs
```

The integration test writes synthetic practice evidence. Use a disposable local database. The test checks cross-tenant access, role access, duplicate event replay, changed-payload rejection and scoped summaries. It is included but not yet executed. Do not consider the database security validated until these and additional reviewed tests pass.

## Offline and preview

The production-mode service worker currently provides only a public offline fallback page. It never caches authenticated pages or responses. The Dexie outbox file is a schema stub, not functioning sync. Practice needs an online server and the app must not claim unsent work is saved. The standalone `preview/grade1-preview.html` can be opened directly in a browser without installing dependencies; it is a separate instructional UI preview using the same public practice data and a workbook-inspired pretend shop. It does not authenticate, persist personal information, assign grades or award Change. No real learning record is created.

## Project layout

- `src/app/`: Next.js student, adult, login, workspace, practice and settings routes.
- `src/components/`: presentation components and central brand adapter.
- `src/lib/`: server-only identity/Supabase adapters, theme definitions, planned offline data contract.
- `supabase/migrations/`: initial tenant/membership/enrollment schema, deny-by-default policies, practice items, scoped response/summary RPCs.
- `public/content/`: public versioned instructional practice (not secure assessment content).
- `public/brand/`: temporary logo, mascot, icons and asset registry.
- `docs/`: supplied specifications, architecture, traceability and test status.
- `tests/` and `scripts/`: local verification and seed tooling.

## Branding patch later

The current logo and mascot are explicitly temporary. Replace the files or update `public/brand/manifest.json`, and regenerate the PWA icons. Theme presets live in `src/lib/theme/palette.mjs`; corresponding CSS tokens live in `src/app/globals.css`. Do not change domain data or permission policies when swapping assets. See `docs/BRANDING.md`.

## Deployment gate

Use separate Supabase projects for development/staging/production and isolate Vercel preview credentials. Do not point preview deployments to production. Use a reviewed Git workflow and lockfile, apply migrations first to a disposable database, and validate RLS and RPC grants independently. Before any external pilot: complete account provisioning/recovery/MFA and authorization review, student privacy and legal review, accessibility and browser testing, content review, rate limits, retention, audit/incident/backup workflows and load testing. Vercel deployment remains intentionally unperformed.

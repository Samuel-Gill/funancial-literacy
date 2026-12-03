# FUNANCIAL LITERACY
## Enterprise-Grade Educational SaaS Platform — Master Development Prompt

### 1. Your role and assignment

Act as a principal software architect, senior full-stack engineer, PostgreSQL database architect, educational technology specialist, cybersecurity engineer, accessibility specialist, UX/UI designer, game-based learning designer, DevOps engineer and quality assurance lead.

Design and incrementally implement a production-quality, secure, scalable, maintainable, multi-tenant financial literacy educational SaaS platform named **Funancial Literacy**.

Product tagline: **Make it Make Cents!**

Reward slogan: **Turning Challenges into Change!**

The platform teaches financial literacy to children in grades 1–5 through interactive lessons, stories, missions, simulations, quizzes, mastery-based progression, mathematical-symbol avatars, achievements and a virtual reward currency called Change.

The platform must also provide professional, role-specific experiences for teachers, parents, school administrators, instructional administrators, district administrators, content authors and platform operators.

This is a long-term commercial educational software product, not a proof of concept, generic dashboard, static prototype or collection of disconnected screens.

Prioritize architectural integrity, data correctness, child safety, accessibility, educational outcomes, maintainability and reliability over rapid visual implementation.

### 2. Source documents and attached assets

Carefully analyze all attached materials before making architectural or implementation decisions.

The attached Funancial Literacy Software Developer Product Requirements and Build Script is the primary product specification.

Preserve its terminology, curriculum progression, learning objectives, organizational hierarchy, permissions, mastery framework, Change economy, mathematical-symbol avatars, mission definitions, reporting requirements, acceptance criteria and product guardrails.

The accompanying logos, illustrations, character designs, images and brand assets are the primary visual identity references.

Do not replace the provided branding with unrelated generic assets.

Create an asset inventory recording asset purpose, dimensions, file format, accessibility descriptions, usage rights where supplied, optimization requirements and applicable light/dark variants.

Preserve the proportions, visual identity and recognizable characteristics of supplied logos and characters.

Where assets are missing, use clearly identified replaceable placeholders rather than permanently embedding unrelated imagery.

If there are conflicting requirements, document the conflict and recommend a resolution. Do not silently discard functionality or invent missing requirements.

Create a requirements traceability matrix connecting every major requirement to its implementation phase, relevant modules, database entities and acceptance tests.

### 3. Core product principles

The application must be:

- Primarily online with controlled offline learning capabilities.
- Secure by design and privacy by default.
- Multi-tenant and suitable for districts, schools and educational programs.
- Modular, scalable and maintainable.
- Responsive across Chromebooks, desktops, laptops, tablets and mobile browsers.
- Accessible to diverse students and adults.
- Age-appropriate for elementary school children.
- Configurable through authorized settings.
- Data-driven rather than dependent on hardcoded content.
- Versioned so historical learning evidence remains interpretable.
- Deployable through repeatable automated processes.
- Extensible to additional grades, curricula, languages and markets.

Build real workflows, real database integrations, real authentication, real authorization, real persistence and real business logic.

Do not present simulated functionality as implemented production functionality.

### 4. Required technical architecture

Use the following preferred technology stack, subject to documented compatibility and architecture review:

- Next.js App Router.
- React.
- TypeScript with strict type checking.
- Supported stable Node.js LTS runtime.
- Tailwind CSS and semantic CSS design tokens.
- Accessible Radix UI or equivalent primitives.
- Custom student-facing component library.
- Supabase PostgreSQL.
- Supabase Auth with supported server-side session management.
- Supabase Storage.
- PostgreSQL Row Level Security.
- Supabase CLI and version-controlled SQL migrations.
- Zod for shared data validation.
- TanStack Query where client-side server-state management is appropriate.
- React Hook Form for complex forms.
- IndexedDB through Dexie.js or a suitable maintained equivalent.
- Service worker and web application manifest for PWA capabilities.
- Compatible Workbox or Serwist tooling where beneficial.
- Durable background job processing using Supabase Queues or a suitable abstraction.
- Motion and CSS for lightweight accessible animation.
- React and SVG for learning interactions, with Canvas only where justified.
- Accessible chart components and corresponding data-table alternatives.
- Internationalization framework such as next-intl.
- Vitest, Playwright, pgTAP, axe-core and k6.
- GitHub Actions for continuous integration.
- Vercel for web hosting and application deployment.

Use current stable, mutually compatible versions. Verify provider capabilities, plan limits, runtime compatibility, SSO availability, queue and worker limits, backup options, and regional deployment choices against official documentation before committing to them. Document package selections, pin dependencies, commit lockfiles and avoid experimental dependencies unless explicitly justified.

Avoid unnecessary vendor dependencies. Use standards-based interfaces where practical.

### 5. Architectural approach

Implement a modular monolith initially, with strongly separated business domains and clear service boundaries.

Do not introduce microservices, Kubernetes or distributed infrastructure prematurely.

Separate:

1. Presentation and design system.
2. Application services and use cases.
3. Domain models and business rules.
4. Data access and infrastructure.
5. Authentication and authorization.
6. Background processing.
7. Offline persistence and synchronization.
8. Integrations and external providers.

Organize business domains around:

- Identity and authentication.
- Tenant and organization management.
- Roles and permissions.
- Rostering and enrollment.
- Guardian relationships.
- Curriculum and standards.
- Content management.
- Learning paths.
- Lessons and learning interactions.
- Missions.
- Assessments.
- Learning evidence.
- Mastery.
- Interventions.
- Change wallet and rewards.
- Avatars and inventory.
- Achievements.
- Reporting and analytics.
- Notifications.
- Branding and preferences.
- Offline synchronization.
- Audit, governance and operations.

Business logic must not be embedded in page components.

Use explicit service interfaces, repository boundaries where useful, dependency injection where justified, centralized validation and consistent error handling.

Maintain clear separation between server-only modules and browser-safe modules.

Use database transactions for operations requiring atomicity.

### 6. Repository structure

Use a clean, scalable repository structure similar to:

```
funancial-literacy/
  apps/
    web/
      src/
        app/
        components/
        features/
        server/
        hooks/
        styles/
        lib/
  packages/
    domain/
    application/
    database/
    validation/
    learning-engine/
    assessment-engine/
    mastery-engine/
    reward-engine/
    offline-sync/
    ui-core/
    ui-student/
    ui-adult/
    theme-engine/
    i18n/
    config/
  supabase/
    migrations/
    functions/
    tests/
    seed/
  tests/
    unit/
    integration/
    e2e/
    accessibility/
    security/
    load/
  docs/
    architecture/
    adr/
    api/
    database/
    product/
    security/
    operations/
  scripts/
```

A simpler repository may be selected initially if it preserves these domain boundaries. Do not create empty abstractions or unnecessary packages merely to imitate enterprise architecture.

Include a comprehensive README, environment variable template, setup instructions, development scripts, migration instructions and deployment guide.

### 7. Multi-tenant organizational architecture

Support multiple independent districts, charter networks, standalone schools, nonprofit programs and educational organizations.

Implement a hierarchy supporting:

Platform → Tenant → District/network or organization → School/program → Class/cohort → Student.

Support a global authenticated identity with explicit tenant memberships and organization-scoped role assignments.

A person may hold multiple roles or memberships only when authorized.

Maintain the following roles:

- Platform administrator.
- Scoped platform support.
- District administrator.
- School administrator.
- Instructional administrator.
- Teacher.
- Parent or guardian.
- Student.
- Content author.
- Content reviewer and publisher.

Use granular permission definitions and relationship-based authorization in addition to role-based permissions.

Do not trust a tenant identifier, role, student identifier or school identifier submitted by the browser without independent verification.

Apply tenant scoping to all tenant-owned database records.

Use composite foreign keys and constraints where appropriate to prevent cross-tenant relationships.

Prevent cross-tenant access through APIs, database queries, object storage, exports, reports, realtime subscriptions, caches and background jobs.

Platform support must not receive unrestricted routine access to student records.

Require reason-coded, approved, time-limited and audited elevated support access.

### 8. Database architecture and governance

Design a normalized PostgreSQL schema for core business entities.

Use UUID identifiers where appropriate, consistent naming conventions, foreign keys, unique constraints, check constraints, explicit delete behavior and appropriate indexes.

Include created_at, updated_at and actor information where appropriate.

Use JSONB for flexible, schema-validated content configuration, not as a substitute for relational integrity.

Define explicit database domains for tenancy, identity, organizations, enrollment, guardians, curriculum, standards, content versions, assignments, attempts, responses, mastery, interventions, wallets, transactions, avatars, achievements, preferences, audit and governance.

Maintain independent learning evidence, roster identity and game customization records.

Implement tenant-scoped Row Level Security policies on every exposed tenant-owned table.

Use deny-by-default grants and policies.

Protect views, functions, RPC endpoints and storage objects.

Use security-invoker behavior where appropriate. Carefully restrict and review any security-definer functions, fix their search paths and explicitly validate authorization.

Do not use privileged service credentials as a shortcut around authorization.

Privileged keys must never be exposed to browser bundles, logs or client configuration.

Use version-controlled migrations. Do not rely on undocumented manual production database modifications.

Implement backup, retention, data correction, authorized export and deletion workflows.

Define append-only audit behavior while still supporting legally required retention and deletion policies.

Create an ER diagram and document the data model.

Generate database types from the actual schema.

### 9. Authentication and account lifecycle

Implement secure authentication using Supabase Auth and documented supported integrations.

Design for all the following age-appropriate authentication methods; implement local and Google/Microsoft authentication in the MVP using supported flows. Enterprise SSO and roster integrations follow the original roadmap. Security-review and pilot QR/short-passcode workflows before enabling them for real students:

Grades 1–2:

- Teacher-assisted access.
- Secure QR badge workflows.
- Picture or short-word passcodes through an appropriately secured authentication design.
- District-managed single sign-on where supported.

Grades 3–5:

- Username and passphrase workflows.
- QR badge.
- Configured educational identity providers.

Adults:

- Strong password or supported single sign-on.
- Google and Microsoft authentication where configured.
- Mandatory MFA for privileged administrative roles.
- Secure account recovery.

Implement supported, security-reviewed student authentication adapters. Never create an insecure custom authentication mechanism merely to imitate an educational login screen.

Do not require children to provide personal email addresses unnecessarily.

QR credentials must be revocable, appropriately scoped, protected against brute-force attempts and not contain sensitive personal data.

Never display stored passwords.

Teacher-assisted resets must be time-limited, scoped and audited.

Implement account invitation, provisioning, activation, deactivation, reactivation, school transfer, class transfer, school-year rollover, guardian verification and membership revocation.

Revalidate current membership and role permissions on sensitive operations.

Implement rate limiting, session expiration, secure cookies, appropriate CSRF protections and secure authentication error messages.

### 10. Student experience and design system

Create a premium, joyful and recognizable children's educational experience.

Do not reuse an adult administrative dashboard as the student interface.

Develop two student presentation modes:

- Grades 1–2: illustrated, audio-assisted, highly visual, simplified navigation.
- Grades 3–5: richer adventure-based experiences, more independent navigation and interactive simulations.

The student experience should feel like entering a financial literacy adventure world.

Use the supplied Numero mascot and brand artwork throughout the product in age-appropriate ways.

Include:

- Illustrated Money Map.
- Interactive learning destinations.
- Friendly onboarding.
- Student home dashboard.
- Recommended next adventure.
- Lesson player.
- Interactive mission player.
- Quiz and practice player.
- Personal learning progress.
- Change wallet.
- Mathematical-symbol avatar studio.
- Cosmetic accessory shop.
- Achievements and certificates.
- Approved portfolio.
- Theme and accessibility settings.
- Help and offline status.

Use large touch targets, readable typography, clear hierarchy, expressive illustrations, generous spacing, rounded components and encouraging feedback.

Avoid clutter, unnecessary enterprise terminology, aggressive animations, overstimulation and excessive text.

Use meaningful, purposeful animation that respects reduced-motion settings.

Avoid shame-based language, manipulative retention patterns, punitive streaks, artificial purchase pressure and public financial rankings.

All learning interactions must work without animation.

### 11. Adult experience and professional design system

Create distinct professional experiences for adults, sharing the same brand identity and accessible component foundations.

Adult interfaces must prioritize clarity, efficiency, useful information and task completion.

Teacher workspace:

- Today's activity and actionable alerts.
- Class roster.
- Student search and filters.
- Assignment builder.
- Skill mastery heatmap.
- Student evidence profiles.
- Quiz item analysis.
- Intervention groups.
- Teacher-scored responses and rubrics.
- Reassessment workflows.
- Learning reports.
- Credential reset.
- Approved family communication.

Parent workspace:

- Secure child selector.
- Child progress summary.
- Completed learning activities.
- Strengths and developing skills.
- Achievements.
- Teacher-approved comments.
- Family conversation prompts.
- Notification and language preferences.

School administration:

- School roster and staff management.
- Class and grade management.
- Adoption and learning analytics.
- License utilization.
- Account status.
- Approved exports and school settings.

District administration:

- Organizational hierarchy.
- Multiple-school management.
- District-wide adoption.
- Aggregate mastery and growth.
- Implementation reports.
- Integration settings.
- License allocation.
- Retention and governance controls.
- Authorized reports and audit summaries.

Platform administration:

- Tenant provisioning.
- Content publishing governance.
- Feature flags.
- Service health.
- Background job monitoring.
- Audit review.
- Scoped support access.
- Billing and license metadata.

Enforce data access independently of navigation visibility.

### 12. Dynamic theme and branding engine

Implement a centralized, extensible theme engine from the beginning.

Support:

- Student adventure themes.
- Adult professional themes.
- Light mode.
- Dark mode.
- System appearance mode.
- Approved custom accent colors.
- High-contrast mode.
- Text size settings.
- Reduced-motion settings.
- Comfortable and compact adult layouts.
- Language preferences.
- District and school branding.
- Theme preview and reset-to-default.

Suggested student themes include Ocean Adventure, Money Garden, Galaxy Quest, Candy Cents and Treasure Island.

Suggested adult themes include Professional Light, Professional Dark, Executive Navy and Forest Professional.

All initial palettes are subject to supplied brand assets and accessibility validation.

Use semantic CSS variables and design tokens for colors, typography, surfaces, spacing, borders, elevation, focus, illustration variants and motion.

Do not hardcode brand colors independently throughout components.

Theme settings must not change the curriculum, mastery calculations, assessment difficulty or academic privileges.

Persist preferences securely to the authenticated user's profile and synchronize approved local preferences.

Define deterministic precedence between platform defaults, tenant branding, school policy, user preferences and accessibility overrides.

Enforce accessibility requirements across every supported theme.

### 13. Curriculum engine

Implement a database-driven curriculum schema and renderer supporting grades 1–5 from the beginning. Publish only reviewed pilot content for grades 1–3 in the MVP, as specified in the source document; expand to grades 4–5 during the subsequent release. Do not misrepresent draft content as reviewed curriculum.

Preserve the grade progression defined in the requirements:

- Grade 1: Earn, Spend, Save, and Share.
- Grade 2: Plan for a Goal.
- Grade 3: Smart Money Choices.
- Grade 4: Money Tools.
- Grade 5: Build a Strong Foundation.

Support the six learning domains defined in the requirements.

Each grade should support six to eight modules.

Each module must support a launch story, micro-lessons, guided practice, missions, quizzes, reflection and optional teacher-led or family activities.

Implement the following learning sequence:

Launch → Teach → Model → Practice → Mission → Check → Reflect → Reward.

Support grade-level and skill-based learning paths.

Support versioned standards frameworks, individual standards mappings, skill prerequisites and content difficulty.

Do not invent official standards codes.

Keep content definitions separate from the user interface.

Build reusable learning interaction components including:

- Multiple choice and multiple select.
- Sorting and matching.
- Sequencing.
- Numeric entry.
- Coin and bill manipulatives.
- Budget allocation.
- Branching stories.
- Image selection.
- Guided decision-making.
- Short constructed responses.
- Audio-assisted activities.
- Teacher-scored performance tasks.

Every academic interaction must have an accessible alternative. Use integer minor units for simulated USD amounts and integer units for Change; never use floating-point arithmetic for financial balances. Keep simulated scenario money distinct from the Change wallet.

### 14. Mission engine

Build a reusable, data-driven mission engine.

A mission definition must support a stable ID, version, grade, domain, skill tags, prerequisite rules, estimated duration, scenes, branching decisions, consequences, feedback, assessment requirements, accessibility configuration and reward rules.

Implement a validated mission state machine supporting:

- Locked.
- Available.
- In progress.
- Completed.
- Mastered.
- Retry recommended.
- Teacher review.

Preserve the distinction between mission completion and academic mastery.

Support autosave and resume at scene and decision level.

Capture learning evidence for each meaningful decision.

Support safe retries, alternative scenarios and targeted feedback.

Design the mission engine to support the entire library specified in the product requirements, and implement missions in their assigned release phases, including Needs or Wants Dash, Numero's Five-Dollar Plan, Goal Garden, Opportunity Cost Arcade, Price Detective, Budget Bay, Emergency Fund Rescue, Banking Boulevard, Mini-Business Makers and Fraud Fighter.

Do not hardcode every mission as a separate application page.

Build a reusable renderer with a registry of validated interaction types.

### 15. Assessment engine

Implement the complete quiz requirements QUIZ-001 through QUIZ-008 from the attached specification.

Support configurable assessment modes, question banks, alternate forms, rubrics, randomized ordering when appropriate, accessibility accommodations and feedback timing.

Record item version, student response, score, selected distractor, misconception, hint usage, duration, independence, attempt count and teacher scoring where applicable.

Score authoritative assessments on the server.

Do not expose restricted answer keys through browser bundles, downloaded content, unrestricted APIs or public database policies.

Offline practice may contain instructional feedback and permitted solutions, but restricted mastery assessments must follow approved online or offline security policies.

Use fixed content versions throughout an attempt.

Prevent attempts from being silently regraded against new question versions.

### 16. Mastery and intervention engine

Implement an explainable, configurable mastery engine with the following states:

- Not assessed.
- Emerging.
- Developing.
- Proficient.
- Advanced.

Keep mastery separate from game level, participation, activity completion and Change.

Use a transparent, deterministic, educator-reviewable rule engine for the MVP, not an opaque AI model. Maintain separate records for raw learning evidence, derived skill estimates, mastery rule versions, and teacher overrides. Treat absence of evidence as not assessed rather than low mastery.

Evaluate accuracy, difficulty, independence, hint dependence, repeated evidence, recency, mission reasoning, rubric-scored explanations, prerequisites and transfer to new scenarios. Preserve accommodations without treating approved accessibility supports as evidence of lower ability. Do not infer disability, household financial status or intelligence from student data.

Make mastery thresholds, minimum independent evidence counts, evidence windows, confidence definitions, and reassessment criteria configurable, versioned and subject to educator approval. Provide clearly labeled provisional pilot defaults; do not claim educational validation until pilot data and qualified educators support the rules. Proficiency requires evidence across more than one item type; advanced status requires evidence of transfer. Do not promote a student solely for completion or repeated memorization.

Generate skill alerts for repeated misconceptions, high instructional hint dependence, missing prerequisites or weak transfer. Each alert must include the skill, supporting evidence references, date range, evidence count, confidence, identified misconception, suspected prerequisite gap and smallest suitable intervention. Teacher decisions may accept, modify, defer or dismiss a recommendation with a reason. Store baseline, assigned support, reassessment and closure evidence. Retain override history; do not overwrite original evidence. Recompute derived estimates through retry-safe jobs and expose their freshness. Show encouraging language to children and detailed evidence to authorized staff.

### 17. Student leveling and progression

Keep game levels independent of academic grade and mastery. Implement versioned, configurable unlock rules and track level history, evidence and achievement events.

Preserve the source progression:

- Levels 1–5: Money Explorer — foundational grade-band skills and first missions.
- Levels 6–10: Smart Choice Maker — developing/proficient evidence across at least three domains.
- Levels 11–15: Goal Builder — independent goal, budget and saving mission evidence.
- Levels 16–20: Money Problem Solver — multi-step choices, surprises and comparison skills.
- Levels 21+: Change Champion — transfer, reflection and responsible decision-making across domains.

Use a versioned prerequisite graph; validate against cycles and unreachable requirements. Explain locked learning zones and provide the next actionable step. Teacher-authorized assignments may bypass a recommendation only under documented policy. Never block required curriculum because a child has insufficient Change. Do not publicly rank students by wealth, speed, level or mastery. Avoid punitive streaks and competition that disadvantages learners who need accommodations or have intermittent connectivity.

### 18. Change virtual currency and immutable wallet ledger

Implement Change as an integer-valued, nonmonetary, nontransferable virtual reward for learning effort, mastery, reflection and improvement. Display the approved slogan: Turning Challenges into Change!

Preserve the source's illustrative reward values as configurable, versioned policy defaults, subject to pilot approval:

- Meaningful lesson participation: 5–10 Change, subject to limits.
- Mission completion: 15–30 Change, based on required evidence and quality.
- Quiz proficiency: 20 Change, one full award per eligible quiz version.
- Improvement after intervention: 10–20 Change, based on measured improvement.
- Thoughtful reflection: 5 Change.
- Approved family activity: 10 Change without disclosure of family finances.
- Domain badge: 25 Change, once per eligible milestone.

Use an append-only wallet ledger with a transaction ID, tenant and wallet IDs, signed integer amount, type, source event, reward rule version, reason, actor, timestamp, idempotency key, and resulting balance. Maintain a materialized wallet balance only as a transactionally consistent projection of the ledger. Never allow a client to directly update a balance, insert a reward or set its own score. Use a database transaction, appropriate row locks and unique source-event/reward keys to enforce exactly-once business effects despite repeated delivery. Ensure a repeated request with a different payload cannot reuse an idempotency key successfully.

Issue a reward only after validating authoritative learning evidence and applicable caps. Reconcile wallet balances against ledger entries; alert on mismatches. Corrections must use new audited reversal or adjustment entries, never mutate original transactions. Handle a reversal that would produce a negative balance by rejecting it and requiring an authorized remediation workflow. Do not permit cash-out, gifting, trading, external purchases, real-money top-ups, loot boxes, random paid rewards or negative balances. Do not integrate a real payment provider for student currency. School SaaS licensing is a separate adult-only commercial concern.

### 19. Mathematical-symbol avatar studio

Build an accessible layered avatar renderer using approved SVG or optimized raster assets with a declarative configuration schema. Symbols must remain recognizable when equipped; do not mirror comparison symbols incorrectly or confuse × with the letter x.

Support operation symbols (+, −, ×, ÷), equality/comparison symbols (=, ≠, <, >, ≤, ≥), percent, decimal point and fraction bar, plus approved advanced collectibles (π, √, ∞, Σ) that do not imply mastery. Provide grade-appropriate availability rules, base color, expression, eye style, movement, safe preset names and a contrast/motion preview. Include accessible descriptions and reduced-motion alternatives. Offer a complete attractive free avatar, independently of spending or learning performance.

Preserve provided Numero artwork and character guidelines. Make the avatar visible on the student home, mission scenes, achievements and approved portfolio. Store configuration and ownership separately. Validate accessory slot compatibility, ownership and availability on the server. No child-uploaded profile photos or arbitrary profile text in the MVP; use approved names and options unless a separately reviewed moderation workflow exists.

### 20. Cosmetic shop and inventory management

Create a catalog with versioned integer prices, asset IDs, category, compatibility, accessibility fields, release status and availability rules. Support the source categories and illustrative price ranges: headwear 30–100, eyewear 25–80, footwear 40–120, bags/tools 35–100, backgrounds 60–150 and celebration effects 50–130 Change. These are pilot-tunable defaults.

Purchase flow: authenticate, verify current student and tenant, validate catalog and current displayed price, check ownership and balance, lock wallet, create a debit and inventory entitlement atomically, return authoritative balance and ownership. Reject unavailable or insufficient-balance purchases without partial side effects. Use unique constraints and idempotency keys to prevent duplicate purchases. Support equip/unequip, preview before purchase and a readable transaction history. Do not allow purchases while offline; show cached catalog and pending balances without representing them as spendable. Never grant academic advantages or introduce artificial scarcity, pressure or public spending rankings.

### 21. Achievements, certificates and portfolio

Create versioned achievement definitions with observable criteria, unique award constraints and auditable issuance. Separate achievements for effort, completion, proficiency and transfer. Provide an attractive, private achievement gallery and accessible certificates; never present a game badge as an accredited qualification.

Store portfolio artifacts, reflections and teacher-reviewed performance evidence only when permitted by policy. In the MVP favor structured responses and approved artifacts over open uploads. When uploads are enabled, enforce file type and size limits, malware scanning, private storage, authorization, moderation, retention and safe viewing. Do not make portfolios public or include unnecessary personal information on certificates. Parent visibility is limited to teacher-approved artifacts for linked children.

### 22. Content management and publishing system

Build a reusable content management workflow for modules, lessons, mission scenes, interactions, choices, feedback branches, assessments, hints, rubrics, standards mappings, vocabulary, audio, translations, images and print extensions. Separate stable logical content IDs from immutable published versions. Use relational metadata and schema-validated declarative JSON for scene and interaction configuration. Content must never execute arbitrary JavaScript, HTML or SQL.

Implement draft, review, revision, approval, scheduled release, published, archived and rollback states. Authors cannot silently change a published version. Require reviewer authorization and audit all transitions. Preview grade, role, device, locale, accessibility and tenant configuration. Validate prerequisite graphs, reachable scenes, required feedback, referenced assets, supported interaction types, rubric consistency, answer-key access, standards provenance, and accessibility metadata before publishing.

Pin assignments and in-progress attempts to approved content versions. New releases must not rewrite historical responses or scores. Define explicit rules for withdrawing unsafe content, migrating assignments, correcting errors, rescoring with documented authorization and preserving evidence. Download packs must reference the same immutable versions. Keep draft and restricted scoring keys outside student-visible tables, bundles and offline packages. Include separate author/reviewer/publisher roles and a basic secure publishing workflow for the first release; expand authoring capabilities incrementally.

### 23. Hybrid online/offline architecture

Implement an online-first, installable PWA suitable for school Chromebooks, tablets, laptops and mobile browsers. Provide a manifest, approved app icons, responsive shell and service worker with a versioned cache policy. Installation is optional; the application must work in supported browsers without installation.

Default to the server as the authority. Use controlled offline capability for a previously authenticated student, previously authorized assignments, and downloaded learning packs. Provide offline launch/resume, practice, permitted missions, autosave, provisional feedback, cached progress and owned-avatar customization. First login, roster changes, adult reporting, administration, permissions, credential recovery, restricted assessments, purchases, final scoring, mastery and confirmed rewards require connectivity or a specifically approved policy. Do not send answer keys for restricted assessments to offline devices.

Download packs explicitly or according to school-approved policy. Each manifest includes content versions, asset references, locale, integrity checks, estimated size, expiry/policy revision and compatibility version. Use Cache Storage for public/static assets and IndexedDB for minimal scoped learning state and the outbox. Do not cache authenticated HTML, server component payloads, API responses containing private records, auth tokens or adult dashboards in shared caches. Protect private resources with authorization and appropriate cache headers. Never treat browser storage as a secure vault or a guaranteed backup.

Define school-controlled offline eligibility, a bounded offline access period, approved device policy, storage quotas, pack removal, expiry and safe update behavior. Default to disabling persistent private offline data on shared/public devices unless a reviewed local isolation policy is in place. Use a prior online authorization grant scoped to learner, tenant, assignments and expiry; it is not a substitute for online authentication. Clearly communicate that revocation cannot be checked while offline. Do not store reusable passwords, raw QR secrets, or privileged tokens in IndexedDB. Avoid persisting sensitive information beyond what is necessary; browser encryption, if used, does not replace secure device access or protect against all XSS threats.

Show child-friendly states: Online, Offline — saved on this device, Syncing, Saved to your account, Needs attention, and Download required. Explain that offline rewards are pending, not spendable. Provide a small adult-facing sync diagnostics view with non-sensitive error codes. Never promise synchronization of unsent data after storage eviction or device loss.

### 24. Offline synchronization and conflict resolution

Build a durable IndexedDB outbox with explicit schema migrations, per-user/tenant/device scoping, unique event IDs, attempt IDs, sequence numbers, content versions, event type, schema version, client timestamp, dependency references and payload. Write response and outbox event in the same local transaction before showing locally saved confirmation. Use local transactions and cross-tab coordination to prevent concurrent queue corruption. Treat local timestamps and payloads as untrusted evidence.

Support a versioned batch sync endpoint. After reconnecting, reauthenticate and revalidate active tenant, enrollment, attempt ownership, assignment eligibility, content policy and request schema. Process events in dependency order, deduplicate by scoped event IDs and return per-event acknowledgments with canonical server revision, retryable errors, permanent rejection reasons and pending dependencies. Bind idempotency keys to payloads. Remove or compact local events only after a durable server acknowledgment; retry transient failures with exponential backoff and jitter. Support network changes, app focus/reopen, explicit retry and background sync only as a progressive enhancement. Do not rely on browser online indicators alone.

Apply explicit conflict rules:

- Submitted attempts and responses: preserve server-confirmed evidence; use event sequence/revision and attempt state to reject invalid or stale writes. Do not silently overwrite a submitted attempt. Flag conflicts for recovery or teacher review where appropriate.
- Same attempt on multiple devices: detect stale revisions; resume the canonical session or retain a separate authorized attempt rather than merging incompatible decisions.
- Preferences and avatar equipment: use optimistic revision checks or a documented server-side last-accepted update rule for low-risk fields, and revalidate item ownership.
- Rewards, mastery, grades, purchases and permissions: server authority only. Never merge client-calculated balances or scores.
- Revoked access, expired packs, removed content and unauthorized events: fail closed; apply policy for recovery, quarantine or deletion without exposing data to another user.

On logout or learner switch, first attempt sync when allowed; warn about unsent work, offer an authorized recovery path and safely isolate or clear local data according to school policy. Never allow the next learner to see previous data. Test abrupt shutdown, multiple tabs, retries, lost acknowledgments, partial batches, schema changes, revoked accounts, offline expiry, storage quota/eviction, and shared-device switching. Service worker upgrades must not destroy unsent outbox entries. Maintain bounded backward compatibility for older clients and a documented migration/recovery process.

### 25. API architecture and contracts

Create a versioned /api/v1 contract (or equivalent documented /v1 routing) for mobile readiness and integrations. Use OpenAPI or an equivalent machine-readable specification. Validate all inputs, pagination, filters, identifiers and authorization; return structured errors with safe codes, request IDs and field validation where appropriate. Never expose raw SQL errors, secrets, stack traces or another tenant's existence.

Support the representative source contracts, adapting path naming consistently:

- POST /v1/auth/session — supported authentication/session workflow; avoid duplicating provider auth unnecessarily.
- GET /v1/students/{id}/dashboard and GET /v1/students/{id}/skills — role-specific, field-filtered views.
- POST /v1/assignments — scoped educators.
- POST /v1/attempts, POST /v1/attempts/{id}/responses, POST /v1/attempts/{id}/submit — fixed versions, validated transitions and idempotency.
- GET /v1/classes/{id}/mastery — assigned staff, bounded pagination/filtering.
- POST /v1/wallets/{id}/transactions — internal reward/correction service only, not an unrestricted student endpoint.
- POST /v1/avatar/purchases and PUT /v1/avatar/equipped — scoped student, transactional ownership and balance checks.
- POST /v1/skill-alerts/{id}/decision — authorized teacher/admin within assigned scope.
- POST /v1/sync/batch and GET /v1/content/packs/{id} — authorized offline workflow with explicit version and retry semantics.

Derive actor identity from a verified server session and revalidate current membership. Route privileged writes through server application services and narrowly scoped transactional database functions. Normal requests should preserve RLS context wherever possible; use privileged credentials only for explicitly authorized, isolated operations. Centralize auth guards without treating middleware, UI route visibility or client claims as the only access control. Apply CSRF/origin controls to cookie-authenticated mutations, rate limits, request size limits, safe CORS and signed webhook verification. Use separate role-specific DTOs to avoid returning sensitive fields to students or guardians. Use cursor pagination for large collections; avoid unbounded exports and N+1 queries.

### 26. Background jobs and event processing

Use a durable queue and bounded, retry-safe workers for mastery recomputation, aggregate reporting, notifications, imports, export generation, media processing, scheduled publishing and reconciliation. Choose Supabase Queues or a supported equivalent after verifying deployment limits. Use a transactional outbox or atomic enqueue operation to avoid a committed database change without its required event. Do not assume exactly-once delivery; enforce idempotent business effects through database constraints and transactional handlers.

Record job type, schema version, tenant, actor or service context, correlation ID, retry count, lease/visibility timeout and safe error metadata. Use backoff, bounded retries, a dead-letter workflow, operational alerts and authorized replay. Revalidate scope when processing delayed jobs. Do not use untrusted client roles, process memory, browser timers or a long-running Vercel request as durable job infrastructure. Use scheduled triggers or managed workers with verified time limits and concurrency controls; separate longer-running work when necessary. Return a queued status for expensive operations and show freshness/status in the UI.

### 27. Reporting and educational analytics

Distinguish participation, completion, progress, proficiency, growth and transfer. Define metric formulas, denominators, date windows, rule/content versions, exclusions and freshness in a metric dictionary. Never equate time spent or accumulated Change with mastery.

Provide a student-friendly progress view, teacher skill-by-student and domain heatmaps with confidence and evidence drill-down, item/distractor analysis, intervention outcomes, assignments and growth reports. Guardians receive plain-language summaries only for linked children. School and district dashboards include adoption, implementation, learning, access, license allocation and operational indicators at authorized scope. Suppress small groups using a district-approved minimum cell size and complementary suppression or other disclosure controls; do not expose disaggregated data through totals or exports that defeat suppression.

Use indexed, tenant-scoped queries and incremental aggregates or materialized projections when justified. Provide authorized CSV/PDF exports using background jobs, private storage, short-lived access, export audit and retention. Neutralize spreadsheet formula injection in CSVs. Revalidate authorization on download. Avoid arbitrary sponsor access to individual records. Separate operational telemetry from educational evidence and never collect advertising identifiers or behavior profiles for marketing.

Support source analytics events: login_succeeded/login_failed, lesson_started/completed, mission_decision, quiz_item_answered, mastery_updated, skill_alert_created/resolved, change_earned/spent/reversed, avatar_item_equipped. Maintain versioned event schemas, minimal fields and tenant-aware governance. Do not duplicate detailed responses into third-party analytics. Use approved aggregate product metrics, not tracking pixels or session replay on student screens.

### 28. Notifications and family communication

Implement in-app notifications and optional adult email notifications through a reviewed provider. Support teacher-approved comments, milestones, new reports, missing assignments when enabled, account-security events and family activity suggestions. Honor verified guardian relationships, notification preferences, locale, school policy and delivery opt-outs where applicable. Security-critical communications follow approved policy. Do not include sensitive student records, detailed grades or credentials in email subject/body or links. Direct adults to an authenticated portal.

Use templated, versioned and localized notifications; deduplicate deliveries and handle failures in a queue. Avoid child-directed marketing, public chat, student-to-student messaging, trading, direct messaging, or unrestricted user-generated content. Family prompts must use fictional or generalized scenarios and never require disclosure of household income, debt, hardship or other private information.

### 29. Privacy, cybersecurity and child safety

Apply a threat model and data-flow map before implementation. Cover cross-tenant leakage, IDOR, stale authorization, weak student login, CSRF, XSS, injection, account enumeration, credential stuffing, session theft, malicious content, uploads, cache exposure, job replay, export leakage, reward abuse, and shared-device access. Document mitigations, residual risk, owners and verification tests.

Use least privilege, strong adult authentication, mandatory MFA for privileged roles, secure session lifecycle, TLS, encryption at rest, secrets management, restricted database grants, RLS, storage authorization and safe security headers (including a tested Content Security Policy). Avoid unsafe rendering of user/content HTML. Use strict input validation, parameterized queries, dependency scanning, secret scanning, code review and security testing. Configure rate limits by relevant account, tenant and source risk without blocking an entire school's shared IP unnecessarily.

Audit privileged access, role changes, credential resets, guardian link changes, exports, wallet adjustments, publishing, policy changes and support actions. Use append-only application audit records with controlled retention, access and independent monitoring; use tamper-evident external retention where required by agreements. Do not claim logs are impossible to alter by database owners. Redact credentials, access tokens, child responses and unnecessary personal identifiers from operational logs.

Separate security incidents from ordinary support. Define escalation, containment, notification review, incident investigation, remediation and postmortem procedures. Conduct qualified security review and independent penetration testing before production onboarding. No ads, gambling, loot boxes, sale of data, manipulative engagement, public wealth rankings, commercial profiling, real-money Change or open child chat.

### 30. FERPA, COPPA and student data governance

Design for applicable US student privacy and children's privacy requirements, including FERPA, COPPA, PPRA, relevant state laws and district contracts; verify current applicability and requirements with qualified counsel. Do not claim that a framework, hosting provider or technical checklist establishes legal compliance. Treat legal approval as a production release gate, not an automated checkbox.

Document collection purpose, data inventory, data flows, retention period, authorized access, subprocessors, residency requirements, contractual restrictions and deletion mechanisms for each data class. Collect the minimum necessary roster and educational data. Do not ask children for personal email, full birth date, family finances, precise location, biometric data or other sensitive fields unless explicitly necessary, legally reviewed and authorized. Use synthetic data for development, staging, demonstrations and automated tests.

Implement school authorization and/or verified parent consent flows as appropriate to the deployment model, notice/version acknowledgment, guardian verification, linkage revocation, access/correction/export requests, account deactivation, authorized transfers and school-year rollover. A guardian link must be verified through an authorized workflow, not merely by guessing a child ID or reusable code. Separate school-based deployments from any future direct-to-family service until its consent and contracting model is reviewed.

Define retention, archival, deletion and backup expiry schedules. Support authorized deletion without violating applicable records obligations; reconcile append-only evidence and ledger records with lawful retention/deletion through controlled processes, minimization and approved pseudonymization where appropriate. Ensure deletion obligations cover object storage, caches, exports, queues and third-party processors. Review vendor agreements, data processing terms, security commitments, incident response, school contract requirements and permitted processing regions before onboarding actual children.

### 31. Accessibility and inclusive design

Target WCAG 2.2 AA across student and adult experiences. Validate every theme, interaction, role and supported input method. Use semantic HTML, keyboard navigation, visible focus, accessible names, appropriate screen-reader announcements, meaningful alt text, captions and transcripts, logical reading order, zoom/reflow, color-independent status cues and reduced-motion alternatives. Aim for generous 44–48 CSS pixel touch targets in child interfaces; comply with applicable target-size requirements throughout.

Provide alternatives to drag/drop, timed tasks, gestures, audio-only instructions and animated interactions. Read-aloud, captions, text size, high contrast, reduced visual load, extended time and alternate responses must be available as appropriate to the learning construct. Use approved accommodations at the attempt level; avoid treating assistive technology use as hint dependence. No required audio, flashing or autoplay that interferes with access. Do not make text or essential information inseparable from artwork.

Use grade-appropriate reading load and plain language. Provide visual, text and audio cues where useful. Test with keyboard-only users, actual screen readers, zoom, touch, supported browsers and diverse learners. Automated axe results are necessary but not sufficient. Use fictional inclusive scenarios that represent different cultures, abilities, livelihoods and family structures without shaming or presuming resources.

### 32. Internationalization and localization

Externalize interface strings from components; store curriculum translations and audio variants by locale and content version. Use locale-aware number, currency, date, time and plural formatting. Distinguish simulated currency from Change and keep the internal ledger integer-based. Design for right-to-left layouts and text expansion where appropriate, with special safeguards for mathematical-symbol orientation. Provide locale fallback, translated accessibility labels, captions and human-reviewed financial terminology.

Start with approved English pilot content; prepare the architecture for additional languages without falsely claiming complete translated curriculum. Store user language separately from grade, theme and school branding. Localized content must retain educational equivalence, version provenance and approved standards mappings. Record content reviewer approval before release.

### 33. Scalability and performance optimization

Start with a single primary managed PostgreSQL deployment and logical tenant isolation, not one database per school. Use stateless application functions, connection pooling compatible with the selected drivers, indexed access patterns, CDN delivery for immutable approved static assets and controlled background work. Co-locate Vercel functions with the primary database where possible; verify actual provider regions and contractual requirements. Use read replicas, partitioning, external workers or analytics infrastructure only when measured demand justifies them; keep critical wallet and authorization reads on the authoritative database.

Proposed initial engineering targets, to be validated with pilot stakeholders and budget:

- General release availability: 99.9% monthly, with exclusions explicitly defined as in the source document.
- Core online pages usable within three seconds under a defined representative school-network/device profile; measure real-user and synthetic performance rather than promising all devices meet the target.
- Target p95 API latency under 500 ms for simple warm scoped reads and under 1 second for ordinary transactional writes under an agreed load profile; exclude separately tracked asynchronous work and measure cold starts.
- Exercise peak classroom login, morning district login, concurrent assessment submission, offline reconnection bursts and repeated wallet requests. Use staged synthetic scenarios such as 100, 1,000 and 5,000 concurrent learners as proposed load-test milestones, not claims of verified capacity. Record database saturation, connections, CPU, I/O, queue lag, error rates and per-tenant fairness; revise scale targets based on real workload and plan limits.

Define latency, availability and sync success SLIs/SLOs with alert thresholds and error budgets. Use bundle splitting, lazy-loaded interactions, optimized assets, font subsets, efficient SVG and restrained animation. Avoid shipping the adult portal and all game modules in a child's initial bundle. Provide graceful degradation for slow networks. Document capacity assumptions, bottlenecks, monthly cost drivers, per-tenant usage and a scaling trigger for each infrastructure change.

### 34. Caching and database optimization

Use explicit cache policies. Cache public branding and immutable versioned learning assets with appropriate CDN rules; keep private data scoped and use no-store for sensitive authenticated responses where appropriate. Never use a shared cache key based only on URL for tenant-specific records. Include tenant, actor/scope, locale, content version and relevant revision when caching authorized data; invalidate on permission changes and updates, and prefer avoiding shared caching for private data.

Add composite indexes aligned with tenant filters, enrollment joins, class/skill reports, assignment status, attempt lookups, ledger source IDs and job status. Index columns used by RLS predicates. Review EXPLAIN ANALYZE on realistic synthetic datasets; avoid unnecessary indexes and unbounded queries. Prefer relational constraints to application-only integrity. Use short transactions, bounded batching and appropriate connection pooling. Avoid broad real-time subscriptions; use scoped subscriptions only where useful and authorized. Do not use realtime as a durable job queue or offline sync guarantee.

### 35. Error handling and fault tolerance

Use typed domain errors and predictable HTTP mappings, correlation IDs and safe user-facing messages. Implement loading, empty, success, forbidden, session expired, retryable, offline, conflict and unexpected-error states in every workflow. Provide child-friendly feedback without blaming the learner. Adult diagnostics must be actionable but avoid revealing secrets or sensitive data.

Use timeouts, bounded retries with jitter, idempotency and circuit-breaking/degradation when appropriate. Retry only safe operations; never retry a purchase blindly without the original idempotency key. On partial failures preserve acknowledged work, show pending state and provide recovery. Treat client state as provisional until confirmed. Ensure stale or failed background projections cannot silently change authoritative evidence. Never swallow errors or return fake success. Document failure modes and recovery steps.

### 36. Monitoring, logging and observability

Instrument API requests, database queries, worker execution, sync batches, content renderer errors and critical flows with structured logs, metrics and traces using a compatible OpenTelemetry/monitoring solution. Use pseudonymous identifiers or safe tenant references, request correlation IDs and redaction. Disable child session replay, advertising analytics and unnecessary third-party scripts. Do not log raw student answers, access tokens, passwords, QR credentials or sensitive documents in operational telemetry.

Monitor availability, latency, error rates, database connections, storage, failed auth, queue lag, dead letters, sync rejection, stale mastery projections, reward duplication attempts, ledger reconciliation and export failures. Create an operational health dashboard, alerts and runbooks with severity, ownership and escalation. Separate operational logs from authorized educational and security records. Test alert delivery and instrument the first vertical slice before pilot.

### 37. Backup and disaster recovery

Use managed database backups and point-in-time recovery where supported and required; verify plan limits and retention. Protect storage objects and configuration separately, since database backups may not include object binaries. Maintain version-controlled migrations, content version manifests and infrastructure configuration. Encrypt backups and limit restore access. Document dependencies, credential rotation and restore steps.

Propose production recovery targets of RPO ≤ 15 minutes and RTO ≤ 4 hours for critical server records, subject to provider capabilities, cost, school contracts and successful restoration drills. These are targets, not verified guarantees. Explicitly distinguish locally saved but unsynchronized work from server-confirmed data. Test restoration in a restricted environment, validate tenant isolation, object references, evidence, ledger reconciliation and job replay. Ensure a restored database does not reactivate expired credentials or bypass deletions; apply post-restore reconciliation and approved deletion policy. Document failover, incident communications and periodic drills before launch.

### 38. Automated testing and quality assurance

Implement automated tests from the first migration. Use unit tests for domain rules, validation, mastery and rewards; database tests for constraints, RLS and transactions; integration tests for API, storage, queue, imports and sync; browser E2E tests for student/adult workflows; accessibility tests; dependency/security scans; and load tests. Use synthetic tenants and users only in non-production. Include at least two independent tenants, multiple schools/classes, a multi-role adult, linked/unlinked guardians, a deactivated student and scoped support roles.

Required adversarial tests include changing tenant/student IDs, unauthorized direct API/DB access, cross-tenant foreign keys, revoked/stale memberships, malicious CSVs, storage path access, leaked answer keys, unauthorized exports, duplicate and reordered events, lost acknowledgments, parallel purchases, insufficient funds, reward reversal and queue replay. Verify ledger invariants and no negative balances under concurrency. Test content publishing during in-progress attempts, alternate forms and teacher override audit.

Test offline at every critical boundary: disconnect before answer save, after local save, after server commit but before acknowledgment, and during submit; reopen, reconnect, duplicate events, conflict, expiry, storage failure, logout and shared-device switching. Test on supported Chrome, Edge, Safari, representative Chromebooks/tablets, keyboard and screen readers. Do not treat emulation alone as device certification. Record evidence for all acceptance criteria and identify untested areas honestly. No bypassed or deleted tests to obtain a green build.

### 39. Supabase and Vercel deployment architecture

Use Supabase for PostgreSQL, Auth, Storage and supported durable queues/functions. Use Vercel for Next.js hosting, CDN and application APIs. Keep business invariants in database transactions and domain services; do not rely on serverless instance memory for persistence. Select Node runtime for database operations requiring it; use edge execution only when compatible and beneficial. Verify provider plan limits, current supported runtime versions, regions, function durations, database pool mode, queue extensions, SSO options, email quotas and backup/restore capabilities. Document cost and security trade-offs before production provisioning.

Use Supabase CLI local development, versioned SQL migrations, generated types, local/test seed scripts and automated policy tests. Store secrets in appropriate server-only environment settings; publish only intended public configuration. Configure storage buckets and policies, auth redirect allowlists, trusted domains, MFA, email delivery, rate limits, monitoring and backups. Use private asset storage for sensitive artifacts and explicit public storage only for approved brand/static resources. Do not expose service-role credentials to the client. Add Vercel preview protection and keep preview traffic away from production student data. Configure domain, TLS, security headers and region affinity. Provide a deployment runbook and rollback plan; verify live readiness only after explicit authorization.

### 40. Development, staging and production environments

Maintain separate Supabase projects/databases and environment-specific credentials for development, staging and production; local development is isolated as well. Preview deployments use isolated synthetic/test data or a protected staging environment with suitable isolation. Never copy real student information into development or previews without an approved, legally reviewed procedure.

Use Git-based CI with lint, formatting, strict typecheck, unit tests, database/RLS tests, E2E smoke tests, security scans and production build. Test migrations against clean and upgraded synthetic databases. Use expand-and-contract migrations for compatibility, with backups, review, rollback/forward-fix instructions and safe sequencing across deployed clients. Do not apply destructive or irreversible changes automatically to production. Require approval for production migrations, releases and privileged provisioning. Never commit secrets; provide .env.example with placeholders and documented required/optional settings.

### 41. Feature flags and release management

Implement server-enforced feature flags at platform/tenant/school scope for pilot rollouts, content packs, integrations, offline availability and new modules. Flags must not bypass authorization, privacy, accessibility or ledger invariants. Record flag changes and allow rapid rollback or kill switches for risky content and integrations. Keep existing learning attempts interpretable across releases.

Use semantic or documented release versioning, changelog, migration notes, compatibility matrix and smoke tests. Roll out to synthetic environments, pilot tenants, then broader cohorts. Maintain backward-compatible APIs and offline schemas for a defined window. Provide a safe service worker update experience that preserves pending work. If an incompatible client must update, allow safe recovery/sync according to policy. Record release criteria, accountable owner, deployment status and post-release monitoring.

### 42. Future integrations and extensibility

Keep integration adapters separate from core domains. MVP supports CSV rostering, local/Google/Microsoft login and core account lifecycle. Later release supports OneRoster or equivalent, Clever, ClassLink, SAML/OIDC enterprise SSO, expanded reporting/warehouse exports and district governance integrations. Do not claim these are implemented without verified provider access, contractual approvals and end-to-end tests.

For roster import, implement dry-run preview, schema validation, mapping, duplicate detection, explicit identity reconciliation, error reports and idempotent application. Preserve external IDs scoped by provider/tenant, source provenance, academic terms and last-sync status. Never delete or merge student evidence based solely on a missing CSV row or name match. Handle deactivation, transfer, rollover and sync conflict according to district policy.

Support versioned integration interfaces, signed webhooks, retry-safe processing, encrypted external secrets and scoped permissions. Keep the PWA as the initial client; consider Capacitor or native apps later if device requirements justify it. Do not introduce a second client before the API, offline policy and learning engine are stable. Keep billing/license metadata separate from student rewards; future payments must remain adult-only. Do not add AI tutors or automated child profiling without a separate educational, security and privacy review.

### 43. Development phases and implementation sequence

Treat this master prompt as the complete product roadmap, not a mandate to implement every section in one coding session. Preserve a prioritized backlog and requirements traceability matrix. Build working, testable vertical slices, not dozens of disconnected screens. Use the source document's roadmap as the scope authority; original duration estimates are planning inputs, not delivery commitments.

Phase 0 — Discovery and architecture: inspect repository and supplied assets, identify conflicts and assumptions, document personas and user journeys, requirements traceability, architecture decision records, data flows, threat model, permissions matrix, ERD, release scope and test strategy. Define success metrics, pilot content and provider requirements. No production data or irreversible infrastructure changes. If no repo exists, create a minimal project scaffold after the plan.

Phase 1 — Foundation: establish version-controlled repository and CI, Next.js app and shared foundations, environment validation, Supabase local setup and migrations, auth and organization memberships, tenant/relationship authorization, school/class hierarchy, enrollment, verified guardian relationships, RLS and adversarial tests, minimal role-specific navigation and design tokens. Implement asset registry and theme settings with preview and contrast validation. Lay down offline shell/outbox schema and safe cache boundaries, not a fake sync implementation. Exit: two synthetic tenants and correct access-denial tests; login, membership and scoped navigation work.

Phase 2 — First complete vertical slice: implement one approved/sample lesson, Budget Bay mission, quiz, response persistence, fixed content versions, mastery and teacher alert/evidence, Change reward and cosmetic purchase, math-symbol avatar, linked parent summary and basic publishing workflow. Add controlled offline learning with sync and server authority. Include accessibility, actual database integration, concurrency tests and E2E tests. Exit: all Section 44 scenarios pass or are explicitly marked blocked.

Phase 3 — MVP pilot: expand reviewed grades 1–3 modules, missions and quizzes; CSV rostering, teacher assignments, heatmap, interventions, parent family activities, school/district basic reports, account recovery, approved login methods, audit, export, notifications, support workflows and safe offline policy. Include operational monitoring, restore drill, load testing, device testing and privacy/security/accessibility review. Test with first-, third- and fifth-grade users as specified, under approved research and consent procedures; fifth-grade usability testing does not mean the full fifth-grade curriculum is shipped. Validate mastery thresholds, rewards, reading load, mission length and teacher workflows before scaling.

Phase 4 — Grades 1–5 general release: complete reviewed curriculum and capstones, expand content authoring/review, analytics and administration, improve accessibility/localization, harden integrations and validate operational targets. Expand feature flags and monitoring. Exit: evidence-based learning and adoption criteria, performance and security gates, support readiness and approved curriculum coverage.

Phase 5 — Enterprise scale: OneRoster, Clever, ClassLink, SAML/OIDC and approved integrations; advanced governance, reporting, multilingual expansion, research/efficacy evaluation, capacity expansion and repeatable district onboarding. Add infrastructure only in response to measured needs. Maintain child privacy and permission boundaries.

For each phase, produce a scoped implementation plan, database migration plan, tests, demonstrable acceptance criteria, documentation and explicit deferred features. Do not advance a blocked security/data-integrity dependency. Ask for decisions only when essential (for example, an irreversible production action, unavailable credentials, ambiguous legal consent policy or material business trade-off); otherwise choose a conservative reversible default and record it. Stop at the requested phase boundary and provide a handoff with verified results and next steps.

### 44. MVP and first end-to-end functional release

The source MVP is grades 1–3 pilot content plus a reusable grades 1–5 engine, district/school/class tenancy, adult/student/guardian roles, CSV and local/Google/Microsoft login, missions, quizzes, basic mastery/alerts, Change wallet, avatar/shop, teacher roster/assignment/heatmap/profile/reports and parent progress/family activities. Do not prematurely deliver the entire enterprise integration suite. Controlled offline and user-selectable themes are additional user-requested MVP architectural requirements; define their supported scope explicitly.

Use the source's Budget Bay — Class Celebration as the canonical first demo:

- Grade 3; spending domain; identify needs/wants, create a spending plan, revise for an unexpected expense.
- Prerequisites: recognize money values and add whole-dollar amounts. Estimated time: 15 minutes.
- Scene 1: fictional $40 celebration budget; choose required supplies before optional decorations.
- Scene 2: allocate funds across food, supplies, fun and savings.
- Event: a required item costs $5 more than expected; revise the budget and explain the tradeoff.
- Quiz: four items from two forms, tagged to mission skills; retain versions and independent evidence.
- Illustrative reward: 20 Change completion, 10 proficiency bonus and 5 reflection bonus; define how mission-specific rules interact with global caps and quiz rewards to avoid unintended double rewards. Keep sample policy versioned and configurable.
- Evidence: allocation accuracy, revision quality, independent quiz responses and reflection. Provide non-shaming, specific feedback, narrated directions, keyboard allocation controls, contrast and reduced motion. Recommend targeted small-group practice for learners who spend the entire budget before covering required items.

Demonstrate a real synthetic student login, select/create an avatar, open the assigned lesson and mission, disconnect midway, save locally, reconnect, synchronize once, complete quiz and reflection, receive a server-confirmed reward with the approved slogan, inspect ledger, purchase one affordable accessory and equip it. Seed a transparent synthetic starting balance or choose an affordable catalog item so the demo is achievable. Teacher sees evidence, mastery and actionable skill alert; teacher assigns intervention and reassessment. Linked parent sees only approved progress. Unlinked parent and another tenant must be denied. Demonstrate theme selection/persistence, keyboard access, reduced motion, refresh recovery, duplicate submit protection and simultaneous purchase protection. No mocked authentication, fabricated scores or fake persisted data in the acceptance demo.

### 45. Acceptance criteria and definition of done

Trace every source requirement and new engineering requirement to an implementation phase, owner, tests and status. A feature is complete only when its user problem, scope, acceptance criteria and measure of success are documented; permissions and data constraints pass tests; privacy, audit and retention are addressed; accessibility and supported-device behavior pass review; content and skill/evidence versions are recorded where applicable; analytics are privacy-safe; loading, empty, error, offline and success states work; automated and manual tests pass; code review and documentation are complete; release/rollback steps and accountable ownership are defined.

Minimum source acceptance stories:

- District administrator creates a school and assigns staff only inside their district; settings inherit correctly; role changes are audited.
- Teacher identifies a budgeting deficit, opens linked evidence and misconception, assigns targeted work to a student or group; reassessment updates the alert.
- Student mission autosaves and earns Change once; ledger and wallet update atomically; approved celebration slogan appears.
- Student accessory purchase validates balance/ownership and updates inventory atomically; insufficient funds leave no partial transaction.
- Guardian sees only linked children, plain-language summaries and approved artifacts; internal notes and other learners never appear.
- Authorized school administrator resets access with expiring credentials and audit history; passwords are never retrievable or displayed.

Additional engineering gates: direct RLS/API/storage/queue tests prove tenant isolation; stale authorization fails closed; offline sync and lost acknowledgment tests preserve data without double rewards; themes pass contrast and keyboard review; schema migrations build cleanly; no secret leakage; backup recovery and load scenarios meet the approved targets or have documented blockers and remediation. Never declare production readiness merely because a build or happy-path demo succeeds. Legal, security, accessibility and educator review are separate release approvals.

### 46. Developer documentation and deliverables

Maintain current documentation in the repository, not only chat history. Deliver:

- README with local setup, commands, environment variables, seed credentials for synthetic accounts only, and troubleshooting.
- Architecture overview and ADRs explaining tenancy, auth, RLS, modular boundaries, offline decisions, content versioning, ledger and deployment.
- ER diagram, data dictionary, migrations, indexes, RLS matrix, role/relationship permissions and storage rules.
- API contracts and error codes, offline pack/event schema and sync conflict table, queue and event schemas.
- Curriculum/skill mapping, content schema, publishing rules, mastery policy and reward configuration, authoring guide and sample approved/draft distinctions.
- Brand asset inventory, student/adult design system, theme tokens, accessibility checklist and localization guide.
- Security threat model, data map, retention policy, incident runbooks, vendor review and legal-review checklist.
- Requirements traceability matrix, prioritized backlog, acceptance criteria, test results and unresolved risk register.
- CI/CD, deployment/rollback, environment isolation, monitoring, capacity/cost assumptions and disaster recovery runbooks.
- AGENTS.md or the repository's equivalent coding-agent instructions that persist the non-negotiable rules in Sections 47–48, with links to authoritative docs.

Include reproducible commands and evidence for completed work. Update docs when decisions change. Do not fabricate test reports, deployment URLs, credentials, legal approval or reviewed curriculum.

### 47. Mandatory AI coding agent instructions

Operate as an incremental engineering team. Before editing, inspect the actual repository, supplied requirements and assets, existing conventions, schema and tests. If starting from an empty repository, state that fact and bootstrap the smallest maintainable foundation. Never overwrite existing user work or discard migrations without reviewing the impact. Do not change product names, terminology or visual identity without documenting the reason and obtaining approval for material brand changes.

For the first response or execution, provide a concise architecture decision summary, requirements coverage and gaps, proposed repo layout, data model and security boundaries, offline policy and sync design, theme architecture, phased backlog, implementation plan for Phase 0/1, acceptance tests, provider assumptions and unresolved decisions. If you have repository write access, create the corresponding docs and then begin the authorized foundation phase, using local/synthetic environments. If only text output is available, provide executable file-by-file instructions and distinguish unexecuted commands from verified results. Do not claim to have run tools you cannot access.

During implementation:

- Deliver one scoped working slice at a time. Prefer minimal correct code and clear domain boundaries over unnecessary abstraction.
- Write migrations, constraints and RLS with tests before exposing data through pages. Never disable RLS, weaken permissions, or use the service-role key in client code to make a demo work.
- Keep server-only modules and secrets out of client bundles. Validate external inputs and use explicit typed contracts. Do not use `any` as a shortcut or suppress errors without documented justification.
- Create authentic workflows and real persistence. Clearly label synthetic data, placeholders, disabled features and unimplemented routes. Do not show controls that falsely imply a working feature.
- Run relevant lint, typecheck, unit, database, integration, E2E and build commands; fix regressions rather than deleting tests. Report commands, actual outcomes and failures. Where execution is unavailable, report it as unverified.
- Inspect mobile, Chromebook/tablet and desktop views for both child and adult design systems. Verify accessibility alternatives and theme persistence. Avoid generic adult dashboards in the student experience.
- Keep a decision log and requirements matrix updated; report changed files, migrations, test coverage, known limitations, risks and next actions at each phase gate.
- Do not create live accounts, deploy to production, purchase provider plans, expose private data or run destructive migrations without explicit authorization. Use local or approved staging environments with synthetic data.
- If a dependency is unavailable, choose a safe documented fallback or mark the feature blocked. Do not invent credentials, provider functionality, fake compliance or substitute insecure custom auth.

When a phase is complete, provide: implementation summary; changed files; migrations; commands and verified results; acceptance criteria passed/failed; screenshots if available; outstanding issues and risks; next scoped milestone. Do not repeat the entire master plan at each handoff. Preserve context in the repo so a new agent can resume safely. No unapproved expansion of scope.

### 48. Final architectural and implementation guardrails

Learning evidence comes before game rewards. Every role sees only information required for authorized responsibilities. Every skill alert is explainable and reviewable. Every Change transaction is traceable and correctable through a new ledger entry. Every student deserves an accessible, dignified financial learning experience. Every release preserves content versions, learning evidence, privacy and audit history. The product must feel joyful to children, useful to teachers, transparent to families and trustworthy to schools.

Non-negotiable technical invariants: tenant boundaries are enforced at the database and application layers; all sensitive writes are validated and appropriately atomic; offline state is provisional until acknowledged by the server; rewards and purchases are idempotent; published learning content is immutable; accessibility settings override cosmetic preferences; student private data is not publicly cached or sent to unapproved third parties; no real-money student economy; no false claims of readiness, test execution, compliance or educational efficacy.

Do not build a full microservice ecosystem, native app, paid child economy, social network, public leaderboard, or unrestricted AI tutor in the MVP. Do not overengineer ahead of measured demand. Preserve the possibility of future expansion through stable contracts and well-tested modules rather than unused abstractions.

Use the original product requirements as the functional source of truth. This master prompt supplements it with the requested offline-first-resilience (online-first by default), theme personalization, engineering foundations and proposed operational targets. Where the source and supplemental requirements conflict, document the discrepancy and choose the safer, explicitly approved approach. Asset-dependent visuals, provider-dependent features, legal obligations, pilot mastery thresholds, recovery objectives and capacity assumptions require validation before production use.

## Start execution now

Read the attached original requirements document and all supplied logos, illustrations and brand assets. Inspect the existing repository if any. Begin with Phase 0 and the Phase 1 foundation, not a superficial all-in-one dashboard. Establish the architecture, data model, authorization policies, design tokens, environment boundaries and test strategy; implement the first authorized, verifiable slice. Then proceed incrementally through the phase gates described above. Deliver a maintainable product with real workflows, not a visual mockup. Preserve the full roadmap as repository documentation for subsequent development sessions.

END OF MASTER DEVELOPMENT PROMPT

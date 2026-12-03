# Architecture baseline — ADR-001 to ADR-006

Status: initial engineering draft, not independently security reviewed.

## 001: Modular monolith
Next.js App Router on Vercel, Supabase Auth + PostgreSQL as authoritative storage. Server components/actions call a request-scoped Supabase client with caller identity. Domain services and durable workers will be separated when introduced; no microservices initially. Use regional colocation and connection pooling when direct connections become necessary. Current practice RPCs use PostgREST rather than direct DB connections. Provider limits, cost and region selections require deployment-time verification.

## 002: Tenancy and permissions
Global auth identity, explicit tenant-scoped membership, organization tree, enrollment and authorized guardian links. Composite tenant foreign keys prohibit cross-tenant links. Current access is deny-by-default: member reads own active memberships and tenant, preferences scoped to own surface; other raw data closed. Practice writes only via restricted security-definer RPC with fixed search_path, current auth.uid, active enrollment and tenant; response events are immutable through authenticated APIs. Teacher summary scoped to a class membership, parent summary only authorized guardian links. Teacher/school/district role management, MFA, organizational type/cycle validation, role validity periods, deactivation/revocation races, scoped support, column visibility, audit/retention, and operational controls need additional design and tests before launch. No broad access by platform support. Grant only necessary permissions and review default grants on target project. Audit table is schema-only; no audit completeness claim.

```mermaid
erDiagram
 TENANTS ||--o{ ORGANIZATIONS : contains
 TENANTS ||--o{ MEMBERSHIPS : scopes
 ORGANIZATIONS ||--o{ MEMBERSHIPS : assigns
 MEMBERSHIPS ||--o{ ENROLLMENTS : learner
 MEMBERSHIPS ||--o{ GUARDIAN_LINKS : authorized_relationship
 MEMBERSHIPS ||--o{ PRACTICE_RESPONSES : creates
 PRACTICE_ITEMS ||--o{ PRACTICE_RESPONSES : fixed_version
 TENANTS ||--o{ PREFERENCES : scopes
 TENANTS ||--o{ AUDIT_EVENTS : scopes
```

## 003: Learning data
Workbook-derived practice items have stable IDs, version, skill, provenance, choices, and teaching feedback. Current 17-item JSON is public practice and has no restricted answers. SQL seed stores matching version and expected answer in private schema. `record_practice` accepts only a predefined response, uses server grading and idempotency key bound to the payload and membership. Repeat attempts with new IDs are intentionally permitted practice. No mastery, rewards, assessments, assignments or academic grades are calculated. Future version changes must use new immutable content rows and manifests; no overwrites of evidence. Phase 2 must model assignments, attempt state and version pinning, item forms, raw evidence, mastery rules, intervention lifecycle, reward event and ledger transaction, plus inventory and approvals.

## 004: Themes and branding
Separate student and adult visual surfaces, shared component foundations. Semantic tokens and a role-scoped preset registry. DB persistence of theme, large text, reduced motion, contrast override and adult density. Initial contrast tests cover selected token pairs only. System appearance, custom accent validation, tenant branding precedence, localization and full WCAG review pending. Logo, mascot and icons are replaceable placeholders. Workbook visual designs are reference only, not final brand identity.

## 005: Offline boundary
Current worker fetches navigation online and falls back to public offline HTML; no private caches. Outbox schema draft only. Future work: reviewed device eligibility, bounded offline grant, immutable content pack + integrity checks, local transaction linking response and outbox event, dependency ordering, retry, server ACK and conflict handling, logout isolation, multi-tab coordination and storage eviction tests. No offline purchases, restricted answer keys or authoritative scoring. Public standalone preview is not authenticated offline sync.

## 006: Operations and phase gates
Separate environments, no production secrets or deployment in this release. Pin packages after registry access and verify security advisories. Proposed initial performance goals from source: 99.9% availability after GA, core pages interactive in 3 seconds on supported school networks. Capacity, RPO/RTO and SLOs need measured pilot data and budget; no performance guarantee. Queue jobs and immutable wallet design planned before first full vertical slice. Phase 2 target: Budget Bay lesson/mission/quiz, server-scored evidence, versioned mastery, atomic Change ledger and purchase, teacher evidence, parent summary. Grade 1 practice is an additional early slice, not a replacement for Budget Bay. Pilot content is draft and must receive educator review; standards codes are supplied workbook references, not independently validated.

Official technical references consulted: https://supabase.com/docs/guides/auth/server-side/creating-a-client ; https://supabase.com/docs/guides/database/postgres/row-level-security ; https://nextjs.org/docs/app/getting-started/proxy .

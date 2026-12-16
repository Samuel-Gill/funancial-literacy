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

## 007. Current account and workspace boundary, v0.4.2

This section supersedes foundation-era statements above about missing portals, assignments, branding, MFA and auditing. The application remains one Next.js deployment with Supabase Auth and PostgreSQL. The public offline fallback and student/adult theme boundary are unchanged. The original architecture entries are historical design context.

| Boundary | Current contract |
|---|---|
| Session and membership | The proxy refreshes cookies. Server code calls Auth getUser, then my_workspaces for the caller’s own active memberships in active tenants. A remembered membership ID can only select a returned row. Dashboard paths come from fixed role mappings. |
| Administration | requireAdmin verifies the role and current assurance on the server. Every administration RPC resolves private.admin_actor independently. The sole pre-verification read is the caller’s workspace context, plus existing self-service preferences under RLS. |
| Scope | District administrators manage school administrators and school roles below their district. School administrators manage teachers, students and guardians at their school. Platform operators can provision a new tenant and its initial district administrator and see their own provisioning requests. No platform learner directory exists. |
| Auth lifecycle | A server-only adapter has access only to the Auth Admin creation call. The caller’s SQL request reserves an ID, canonical payload and email digest. The provider creates an unconfirmed user carrying that request in protected app metadata. The SQL finalizer locks and verifies the actor and the unused identity again. Email alone never confers access. |
| Enrollment | The single active enrollment is authoritative for grade, class and term. The learner profile is the instructional display name. A transactional correction also maintains the legacy administrative name projection. Each edit checks the membership revision and records previous and new values. |
| Access changes | Additional adult roles use a new membership. Deactivation revokes guardian links. A separate same-school move changes current class and scoped membership together. Original reviewed assignments remain immutable and scoped to their class. New teachers have the school’s longitudinal practice evidence only for currently assigned learners. |
| Learning | v0.3 persists assignment recipients, rounds, immutable submissions and reviews. The enrollment predicate gates Grade 1. A new insert guard rechecks the snapshot under a shared tenant advisory lock. The admin path uses an exclusive lock. No assignment tables or published content are rewritten. |
| Recovery | A detached publishable-key client requests a Supabase recovery code for the sole, authorized identity on file. The activation action verifies it with Supabase, updates the authenticated user’s password and signs out the transient session. Browsers receive neither an administrator key nor a recovery session from this action. |

### Data and access matrix

| Object | Write path | Read path |
|---|---|---|
| public.memberships.revision | Database update trigger | Scoped roster and existing self policy |
| private.admin_people | Read-only projection over allowed purpose tables, including Auth email | Security-definer directory and snapshot helper only |
| private.profile_changes | Profile correction and transfer transaction with event FK | Scoped audit RPC with previous and new profile snapshots |
| private.account_requests | Prepare, finalize, initial mail claim | Originating active admin only, with digest withheld |
| private.account_attempts | Rate limiter with actor and address-digest locks | Private limiter only |
| private.admin_mfa_windows | Operator inserts an audited grant or restoration | Private policy check only |
| public.audit_events | Restricted write functions and guardian history trigger | Scoped administrative events only. No raw user grants added. |

Private tables have RLS enabled and explicit revocations. Keep the private schema out of PostgREST exposure. New definer functions fix the search path and qualify application objects. New public RPC signatures, parameter validation and grants are in the additive migration. Typed read contracts live in src/lib/admin/types.ts. This repository does not have a generated database client or type-generation pipeline.

### Failure boundaries

An Auth API call and PostgreSQL commit cannot share a transaction. A failed finalization leaves an account without application access. The same actor can resume the exact request within 24 hours. If application setup committed before a mail failure, send a new code from the membership. Old and shared identities are never deleted in compensation. Repeat finalization returns the original membership. An atomic mail claim prevents sending a second initial code during replay. Delivery is a separate provider operation.

Role and tenant checks remain in force with either assurance policy. Normal verification requires an AAL2 claim and a verified factor. For private synthetic testing the server signs the verified caller ID, exact issuer, expiry and minute. The database independently validates the latest unexpired window and proof. The previous minute tolerates a request crossing the minute boundary. Restoration takes effect on subsequent calls. No session settings, UI toggles or user-owned metadata can configure a window.

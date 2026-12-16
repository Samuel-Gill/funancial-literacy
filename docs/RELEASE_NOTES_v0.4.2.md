# Funancial Literacy v0.4.2

**Administrative experience, account lifecycle and application hardening**
December 14, 2026 · Private synthetic staging candidate

## What changed

An administrator can now correct an accidental Grade 5 placement to Grade 1 without recreating a learner. Go to **Student enrollments**, open the learner, confirm the school and classroom, select **Grade 1**, enter a short reason and save. The existing 17 Grade 1 activities become assignable to that learner. Grades 2–5 have an explicit content availability message.

| Priority | Delivered |
|---|---|
| P0 | In-place learner and adult profile editing, grade and term corrections, scoped Auth provisioning, individual activation, human-readable selection, verified workspace headers, direct login, database and server MFA enforcement, additive migration and preserved assignments |
| P1 | Desktop and mobile administration navigation, live scoped metrics, paged search, confirmation dialogs, independent guardian authorization and revocation, additional adult memberships, deactivation and reactivation, activity history and controlled classroom moves |
| P2 | Filters by name or email, role, school, class, grade and active state. Legacy CSV preview resolves organization names, identifies duplicate rows and preserves atomic application. |

The initial administrator still requires a trusted bootstrap. Each later account is created through the application. The mailbox owner sets a password using a one-time Supabase code. Synthetic student usernames resolve only to an operator-controlled domain on an explicitly identified test project. The server never sends a temporary password to the administrator.

## Limits and open work

- This is a staging candidate. The local tests used synthetic identities and a captured test inbox. Hosted Supabase, live SMTP, Vercel configuration, production scale, real-device Safari and Android Chrome, assistive technologies and a full accessibility and privacy review remain unverified.
- Classroom moves are within a school. Open assignments block a move or a correction away from Grade 1. Reviewed assignments stay attached to the original class and are hidden when eligibility changes. Current teachers can see same-school practice history. Cross-school student transfer, rollover and promotion require separate policy and implementation.
- An additional role starts from an authorized, confirmed adult membership. No automatic cross-tenant merge or global email change is available. Shared identities and recovery requiring another authenticator use central identity support. Platform users can provision new districts with an initial administrator. General platform configuration, global reporting and adding further district administrators to existing tenants remain operator responsibilities.
- Bulk CSV remains an advanced import of confirmed, unassigned identities. Automated bulk invitations, OneRoster and a durable delivery queue are deferred. Do not enable real child onboarding, private offline storage, mastery or Change awards.
- The application blocks unauthorized direct administration. Independent security review remains a release gate. No external account or deployment action was taken.

## Deployment impact

Apply the new migration before the web update. Configure the server-only key, recovery email template and protected synthetic alias route. Administrator MFA is mandatory unless the operator explicitly enables both parts of a time-limited staging exception. Review the [operator guide](OPERATIONS_v0.4.2.md), [audit](AUDIT_v0.4.2.md) and [acceptance results](QA_v0.4.2.md). Historical release commands may be obsolete.

## Recommended v0.5 priorities

1. Run the hosted staging rehearsal, verify real device accessibility, review Auth policies and mail delivery, set privacy and retention procedures, and exercise restore and incident response.
2. Define cross-school consent, term rollover and archived work access before implementing transfers and progression. Add central identity reconciliation, recovery approval and delivery monitoring.
3. Measure large-roster search and audit queries. Add targeted indexing, batched imports and delivery retries where measurements justify them.
4. Validate additional curricula with educators, then extend the versioned content model. Continue to separate participation, mastery, assignments and rewards.

# v0.4.2 corrective release · Protected synthetic staging

December 15, 2026 · Operator procedure for the reviewed v0.4.2 source

**Use a protected Preview branch in the existing Vercel project.** Leave its Production branch and domains alone. The application rejects either Vercel production marker for synthetic usernames and the optional MFA window. A deployment named “staging” can still be Production. A production build awaiting promotion still uses Production settings.

## 1. Start from the correct source and database

Use the reviewed v0.4.2 source ZIP with SHA-256 `762d1f803dca849a762e602cd72699e1202050f7f291c2a7c1497fa9155dcdcd`. Alternatively, use the corrected source ZIP and skip patch application. The original pre-v0.4.2 upload needs the original administrative hardening patch first. Keep its local settings private and out of Git. From a clean, tracked v0.4.2 root, place this correction one directory above it and run with Node 22.

```sh
git status --short
git apply --check ../Funancial_Literacy_v0.4.2_Corrective.patch
git apply --index ../Funancial_Literacy_v0.4.2_Corrective.patch
git diff --cached --check
git diff --cached --stat
npm ci
npm test
npm run typecheck
npm run lint
npm run build
```

Use a separate, approved synthetic Supabase project. Confirm no production app or other preview points at it. Check migration history and a restorable backup before any change. **No new migration or dependency is required by this correction.** An existing v0.4.2 database should have all six migrations through `202612140001_v042_administrative_hardening.sql`. Do not reapply it. For an earlier snapshot, follow section 2 of [the operator guide](OPERATIONS_v0.4.2.md) on the verified staging link only. Stop on unexpected drift. Never run a hosted reset or a local seed against a hosted project.

## 2. Configure Vercel before giving the deployment credentials

1. In the existing project check **Settings → Environments → Production** and identify its tracked branch. Create a separate reviewed branch, for example `fl-synthetic-042`, with restricted writes. Ensure it is outside Production and any other automatic environment rules. Never use `--prod`, promote this build or reassign a Production domain to it.
2. In **Deployment Protection**, enable **Vercel Authentication** for Preview with at least **Standard Protection**. Restrict project access to authorized testers. Standard Protection leaves Production domains public. Check for exclusions, public aliases, share links and automation bypasses. If protection cannot be enforced, stop before adding any staging data or secrets.
3. In **Environment Variables**, enable access to System Environment Variables. Use **Preview → specific Git branch → fl-synthetic-042** for every entry below. Check inherited and integration-supplied values for collisions. Never give untrusted pull requests or other branches these credentials. Use the standard Vercel-provided system markers. Do not set or override them manually.
4. Use the Next.js preset, Node 22, `npm ci` and `npm run build`. Deploy the reviewed branch as Preview. Record the commit and stable branch URL. Confirm the deployment shows **Preview** with `VERCEL_ENV=preview` and `VERCEL_TARGET_ENV=preview`. A custom environment is an alternative on eligible plans. Create it in Environments, track only the staging branch, scope the variables to it and expect `VERCEL_ENV=preview` with `VERCEL_TARGET_ENV=staging` for a target named staging. Do not import Production values.
5. In a signed-out browser test the unique deployment URL, branch URL and every alias at both `/login` and `/api/v1/health`. Vercel must challenge or deny before the app responds. An authorized tester should reach the login page and health version 0.4.2. Verify the exact commit too, since the correction retains the version. Rebuild after changing variables and repeat the protection check.

| Branch-scoped variable | Value |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Exact `https://<project-ref>.supabase.co` with no trailing slash. No custom Supabase domain. |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Same project's publishable key from **Settings → API Keys**, available at build and runtime. |
| SUPABASE_SECRET_KEY | Same project's server-only secret key. Only the Auth creation adapter needs it. Never expose it as a public variable. Omission disables creation. |
| FL_ENVIRONMENT | `synthetic-staging` |
| FL_STAGING_PROJECT | Exact 20-character lowercase alphanumeric project reference from the URL, without scheme or domain. |
| FL_STUDENT_DOMAIN | A dedicated, controlled recipient subdomain, without an @ sign. See section 3. |
| FL_MFA_KEY and FL_MFA_UNTIL | Leave both unset for normal verification. They are independent of student alias creation. |

Keep production credentials, the local seed key, SMTP password, database connection string and any protection bypass token out of this variable set. Vercel protection gates the website. Supabase Auth, grants, RLS, RPC checks and tenant restrictions must remain enabled independently.

## 3. Configure hosted Supabase Auth and the mailboxes

1. Under **Authentication**, enable the email/password provider and **Confirm email**. Disable **Allow new users to sign up** and anonymous sign-in. Enable TOTP enrollment and verification. Retain the trusted administrator bootstrap. In **URL Configuration**, set Site URL to the exact protected HTTPS branch origin. Limit additional redirect paths to explicitly used protected URLs. This flow uses a typed recovery code without a redirect callback. A required CAPTCHA or a Send Email hook changes this integration. If one is enforced, stop and validate an approved compatible integration. This UI supplies no CAPTCHA token and the hook replaces the normal mailer.
2. Use distinct, operator-controlled sending and receiving domains. Examples below use the reserved domain `example.org`. Replace it throughout. Verify `mail.example.org` with the SMTP provider, authorize `codes@mail.example.org`, configure its SPF, DKIM and DMARC records and use a dedicated sending credential. Check provider sandbox restrictions. Allow delivery only to approved synthetic staff and test aliases, suppress public forwarding, and disable link tracking. Avoid payload logging.
3. In **Authentication → Emails → SMTP Settings**, enable custom SMTP. Set sender address to the verified sender, sender name to **Funancial Literacy Staging**, host to the provider's SMTP hostname, port to the provider's secure submission port (for example 587 with STARTTLS), and username and password to the issued SMTP credentials. Save these in Supabase. Set the minimum interval to 60 seconds or longer and confirm the actual project quota under **Authentication → Rate Limits**. The built-in sender restricts recipients to project team members. Dashboard custom SMTP initially allows 30 messages per hour per current documentation. Verify your actual limits and provider quota.
4. In **Authentication → Emails → Templates → Reset password**, set the subject to **Your Funancial Literacy account code**. Copy the entire HTML below from `supabase/templates/recovery.html` into the body and save. Editing the local file alone does not update hosted Auth. The recovery template serves first activation and later resets. Leave confirmation, invite and magic-link templates separate. Configure a short email OTP lifetime, for example 600 seconds, and six digits. The form accepts 6–10 digits.

```html
<h2>Set your Funancial Literacy password</h2>
<p>Enter this one-time code on the account activation page.</p>
<p><strong>Verification code {{ .Token }}</strong></p>
<p>Never share this code. If you did not expect this message, ignore it and contact your account administrator.</p>
```

5. Configure an **inbound** subdomain such as `learners.qa.example.org`. Set MX records at the mail host, create explicit aliases or a restricted catch-all delivering exclusively to a private test inbox, and verify a harmless test message arrives. Outbound SMTP does not create inbound mailboxes. Set `FL_STUDENT_DOMAIN=learners.qa.example.org` in the protected deployment. The username `river_042` resolves to `river_042@learners.qa.example.org`. Use 3–40 lowercase letters, digits, underscores or hyphens, starting with a letter or digit. Reserve unique aliases across the whole Auth project. Do not use `.invalid` on hosted SMTP. Keep adult accounts on separate, individually controlled mailboxes and never expose real child details.
6. With mandatory MFA still on, create a synthetic adult and learner in the app. The server calls Admin `createUser` with `email_confirm: false`, binds the request and commits the membership. The ordinary Auth client then calls `resetPasswordForEmail`. In a separate protected browser session the mailbox owner opens `/login/activate`, enters the original address or username, the latest code and a matching 12–128 character password meeting project policy. The app verifies `type: 'recovery'` and updates the password on a separate session. Confirm sign-in, correct single workspace, token rejection on reuse and access denial for an unrelated account. If the hosted project rejects recovery for an unconfirmed account, stop and inspect Auth settings and logs. Never auto-confirm an unverified identity to complete the test.

## 4. Interpret the result and recover safely

The membership and email are separate operations. The database timestamp `initial_mail_at` and the audit action `admin.activation.request` record permission to attempt the request. Neither proves submission or delivery. Only a positive response to the current Auth call shows acceptance. A short-lived, HTTP-only notice links the last response to the current administrator and target. It expires after 90 seconds, can be superseded by another tab, and confers no authority. There is no delivery tracking or background retry.

| What happened | Action |
|---|---|
| Account setup interrupted before a membership is visible | Check Users and Account requests. The originating administrator can resume an unfinished request within 24 hours if Auth creation succeeded. Missing, duplicate, expired or conflicting identities need operator reconciliation. Never delete or merge by email. |
| Membership exists but the tab closed, the request timed out, or setup was replayed | Check the inbox and provider events first. A replay with an existing initial claim skips mail. If no claim ever committed, resuming can make the first attempt. Do not create another account. |
| API accepted the request but no message arrived | Check SMTP acceptance, destination, quarantine, suppression, quotas and the recovery template. Ask the operator to inspect redacted provider logs. A successful API response cannot establish mailbox delivery. |
| Rejection or rate limit | Correct the configuration or wait for both limits. The app allows 30 attempts per actor and five per address digest in ten minutes. Account preparation and the mail claim count separately. Honor the provider interval and hourly quota too. |
| A fresh code is needed | After verifying ownership and waiting for the interval, choose **Users → profile → Account access → Send account code**. The originating platform administrator uses **Account requests** on the original district entry. Confirm once. Each explicit attempt rechecks scope and throttles. Use the newest message. |
| Restricted identity, stale permissions or existing MFA recovery problem | Use central verified recovery. No destination override, password disclosure or silent identity attachment is available. |

## 5. Keep MFA on unless a temporary test is approved

First demonstrate TOTP and synthetic student creation together. If needed, follow section 4 of [the operator guide](OPERATIONS_v0.4.2.md) for a short, operator-approved exception. Verify the exact project reference, URL, database connection and branch first. Generate fresh key material and a matching UTC expiry in the trusted shell. Install both only in the protected server scope and redeploy. Pipe the operator utility’s private SQL directly into the verified staging connection. Never print it to CI logs. The latest database entry checks the issuer and deadline, with a maximum seven-day window. The app also needs the current actor’s server proof.

Confirm the visible UTC warning, denial without proof, cross-tenant denial and denial for an ordinary user. At the end, restore the **database first** using the operator utility, then remove both MFA variables, redeploy and retire stale previews. Verify an AAL1 administrator is challenged again and a verified factor succeeds. Keep enrolled factors. Student aliases still work with mandatory MFA on the protected target. For rollback, keep the six migrations and history, revert just this app revision and reconcile any interrupted requests. The previous UI has the replay defect, so verify mail independently if you roll back.

## 6. Platform administrator scope

| Available today | Operator action or future work |
|---|---|
| Create one independent tenant, its district and first district administrator together. View the current platform membership’s own paged requests, resume eligible setup and request a code to that original administrator's address when eligible. Change personal appearance. | No platform-wide directory, tenant configuration panel, district rename, suspension, administrator replacement, extra district administrator, platform role grant or global audit search. A separate operator process must authorize and record any such change. |
| The legacy `admin_create_tenant` RPC remains for a confirmed unassigned identity. It creates a new tenant only. | Legacy calls do not create the new account-request receipt. They cannot be recovered through the new request list. Never use a known email or copied UUID as proof of authority. |
| A different, separately assigned district or school membership may manage its own authorized users. | The platform role alone has no school roster, student evidence, guardian management, global password reset, shared-identity recovery or impersonation rights. Platform request ownership is tied to the original membership. |

Prioritize a scoped district-administrator succession workflow with verified ownership, target-tenant status checks, last-administrator protection and audited approval. Next add operator handoff for orphaned requests and delivery events with short retention. Keep educational records outside platform administration.

## Provider references

[Vercel environments](https://vercel.com/docs/deployments/environments) · [System markers](https://vercel.com/docs/environment-variables/system-environment-variables) · [Protection](https://vercel.com/docs/deployment-protection) · [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication)

[Supabase Auth settings](https://supabase.com/docs/guides/auth/general-configuration) · [Keys](https://supabase.com/docs/guides/getting-started/api-keys) · [Admin creation](https://supabase.com/docs/reference/javascript/auth-admin-createuser) · [Recovery](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail) · [OTP verification](https://supabase.com/docs/reference/javascript/auth-verifyotp) · [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [Rate limits](https://supabase.com/docs/guides/auth/rate-limits) · [URL configuration](https://supabase.com/docs/guides/auth/redirect-urls) · [Email hook](https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook) · [CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha)

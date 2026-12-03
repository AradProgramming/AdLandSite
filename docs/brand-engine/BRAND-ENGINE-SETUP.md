# AdLand Brand Engine — Deployment and Owner Setup

## Project boundary and current state

AdLand uses its dedicated Supabase project. Do not use the unrelated pre-existing Supabase project.

- Project ref: `xbjnhryecacpxbxfxibb`
- Region: Frankfurt (`eu-central-1`)
- Latest observed project status: `ACTIVE_HEALTHY`
- Six migrations have been applied.
- Nine Brand Engine public tables have RLS enabled.
- Security advisor: zero findings.
- Performance advisor: 12 informational unused-index findings while the tables remain empty; these are not security warnings.
- No Auth users existed at the last inspection; the owner account has not yet been created and verified.

Owner identity: `aradprogramming@gmail.com`

## Live deployment

The Brand Engine route is now deployed and returns HTTP 200:

`https://aradprogramming.github.io/AdLandSite/brand-engine/`

The first-party Brand Engine JavaScript, CSS, public configuration and same-origin vendored Supabase JS client are deployed. The pinned UMD bundle is 222,811 bytes and its SHA-256 is recorded in assets/vendor/README.md. This removes the third-party CDN from the console startup path; it does not by itself prove successful owner login.

## Owner bootstrap — one-time action

1. In Supabase Dashboard → Authentication → URL Configuration, set the Site URL to:
   `https://aradprogramming.github.io/AdLandSite/brand-engine/`
2. Add this exact URL to the Redirect URLs allowlist:
   `https://aradprogramming.github.io/AdLandSite/brand-engine/`
   Avoid broad wildcard redirects for production.
3. Ensure the Email provider is enabled. Current public Auth settings show email enabled, sign-up enabled and email confirmation required.
4. The hosted Site URL / redirect allowlist is not exposed by the available project API, so its current value has not been independently verified. Do not assume the values in `supabase/config.toml` automatically changed the hosted dashboard settings.
5. On the Brand Engine login screen, enter the owner email and request the secure link. The UI calls Supabase signInWithOtp with shouldCreateUser=true only for the exact configured owner email; all other addresses use shouldCreateUser=false. This bootstraps the owner through the email OTP flow without asking for a password. Open the email, confirm the address, then return to the same Brand Engine page and sign in.
6. After the owner account is confirmed and access works, disable public signups if they are not needed. Future team members should be invited by the owner through the Brand Engine member-management workflow.

Never send passwords, OTP codes, magic links, service-role keys or other secrets in chat. Do not place service-role keys in the browser or Git repository.

## Database and security setup — current verification

1. The dedicated project is provisioned and the six migrations are applied.
2. RLS is enabled on all nine Brand Engine public tables.
3. The `manage-brand-member` Edge Function is deployed with JWT verification enabled.
4. Its owner check requires a confirmed Auth user whose email exactly matches the owner email above.
5. An unauthenticated function request returned HTTP 401 as expected.
6. Supabase security advisor currently reports zero findings.

Still required after owner bootstrap:
- Verify a real owner session.
- Test owner-only invitation, role changes, permissions, deactivation and removal.
- Test each role against its intended modules and verify RLS blocks unauthorized actions.
- Verify the private Storage bucket and upload/download/delete behavior with a real session.
- Confirm published content is publicly readable only under the intended publication policy.

## Website configuration

`assets/brand-engine-config.js` contains only the public project URL and publishable key. These values are intended for browser use; database RLS and server-side authorization remain the security boundary. Never put a service-role or secret key in this file.

If the setup notice appears despite the public config being present, check that assets/vendor/supabase-js-2.120.0.js and the published public config file both load successfully.

## Owner-controlled roles

Only the confirmed owner can invite, deactivate, remove or change members and permissions. Roles include admin, editor, analyst, product_manager, campaign_manager and viewer. Per-module permissions are view, manage, approve and publish. RLS and the owner-only Edge Function must enforce these permissions server-side.

## Metrics and data sources

Until real connectors are configured, social channel status, campaign results and website analytics are manual. Mark each record's source. Never present manual numbers as live API data.

## AI Command Center

AdLand Intelligence is the chat-only assistant inside the Brand Engine. It uses the local Ollama gateway on ARADPC; it is not an independent Windows assistant. Remote team access is not enabled. The gateway token is private and must never be copied into this document or public GitHub.

Detailed local model and gateway instructions:
- ADLAND-INTELLIGENCE-SETUP.md
- ADLAND-INTELLIGENCE-KNOWLEDGE.md

## Recovery and migration to a new host/domain

1. Restore the source repository and all local project folders from `D:\AdLand`.
2. Restore the app manifest, public assets, product pages, articles and release metadata.
3. Deploy the static website to the new host and configure the custom domain, HTTPS, redirects, fallback handling and correct base paths.
4. Update Supabase Auth Site URL and the exact redirect allowlist to the new deployed Brand Engine URL.
5. Update the allowed origin list in the local AI gateway only if the approved website domain changes.
6. Test the noindex private console, login, owner-only management, RLS, Storage and public article visibility.
7. Verify sitemap, robots, canonical links, PWA service worker and offline shell.
8. Restore Ollama models and the local gateway on ARADPC if local AI chat is still required.
9. Complete backup, restore and rollback checks before switching DNS or removing the old host.
## Editorial approval and publishing controls — 2026-12-03
- Added role-aware content actions to Brand Engine: approvers can approve draft/in-review/scheduled items without edit/delete controls; publishers can publish approved items once their scheduled time is due; managers retain edit/delete controls.
- Status changes update only status and updated_at. The existing database trigger in migration 202612020003_content_approval_workflow.sql verifies approval/publishing permissions and blocks approvers/publishers from modifying article content.
- The publish action is hidden for future-dated items. There is no background auto-publisher configured; a publisher must trigger the action when the scheduled time arrives.
- Browser role smoke tests with isolated mock data passed: approver can approve without edit/delete; publisher can publish an approved item without edit/delete; future-dated approved content exposes no publish action. Zero browser console errors.

## Live browser verification (2026-12-03)
The public Brand Engine route and same-origin Supabase client are deployed. Live Puppeteer verification returned HTTP 200, loaded the actual Supabase browser client and public config, displayed the sign-in view, and reported no failed assets or browser errors. The 390px mobile layout and English language switch also passed. Owner authentication is still pending hosted Auth URL configuration and owner email confirmation.


## Latest setup checkpoint — 2026-12-03
The user confirmed saving both hosted Auth URL fields with the exact production Brand Engine URL and confirmed that the sign-in page opens. This advances the manual dashboard configuration gate, but real owner authentication has not yet been tested. The next step requires the user's explicit authorization to request the owner sign-in email for aradprogramming@gmail.com. Do not send an email or create an account before that authorization. After the user confirms the email, perform real-session owner, role, RLS, Storage and member-management tests.


## Owner OTP bootstrap fix — 2026-12-03
- Removed the broken fallback to auth.signUp() without a password, which caused Supabase Signup requires a valid password error.
- The sign-in form now uses one OTP path: shouldCreateUser is true only when the normalized email exactly matches the fixed owner email; other emails remain sign-in-only and cannot self-register through this UI.
- This preserves the intended passwordless Secure Sign In experience. Real email delivery and owner session still require live verification after deployment.

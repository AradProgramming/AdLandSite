# AdLand Brand Engine — Deployment and Owner Setup

## Project boundary and current state

AdLand uses its dedicated Supabase project. Do not use the unrelated pre-existing Supabase project.

- Project ref: `xbjnhryecacpxbxfxibb`
- Region: Frankfurt (`eu-central-1`)
- Latest observed project status: `ACTIVE_HEALTHY`
- Six migrations have been applied.
- Nine Brand Engine public tables have RLS enabled.
- Latest inspection found zero security/performance/health issues from Supabase checks.
- The nine Brand Engine tables were empty at the last inspection.
- No Auth users existed at the last inspection; the owner account has not yet been created and verified.

Owner identity: `aradprogramming@gmail.com`

## Owner bootstrap — one-time action

1. **Do not attempt owner login yet.** On 2026-12-03 the public site root returned HTTP 200, but `https://aradprogramming.github.io/AdLandSite/brand-engine/` returned HTTP 404. The Brand Engine route is present on the feature branch but is not deployed yet. Wait until an approved deployment includes this route, then open it.
2. In Supabase Dashboard → Authentication → URL Configuration, set the Site URL to:
   `https://aradprogramming.github.io/AdLandSite/brand-engine/`
3. Add this exact URL to the Redirect URLs allowlist:
   `https://aradprogramming.github.io/AdLandSite/brand-engine/`
   Avoid broad wildcard redirects for production.
4. Ensure the Email provider is enabled. For the first owner bootstrap only, allow the owner account to be created if it does not already exist. The Brand Engine login page first attempts passwordless sign-in and has an owner-only first-account activation fallback for the exact owner email above.
5. On the Brand Engine login screen, enter the owner email and request the secure link. Open the email, confirm the address, then return to the same Brand Engine page and sign in.
6. After the owner account is confirmed and access works, disable public signups if they are not needed. Future team members should be invited by the owner through the Brand Engine member-management workflow.

Never send passwords, OTP codes, magic links, service-role keys or other secrets in chat. Do not place service-role keys in the browser or Git repository.

## Database and security setup — current verification

1. The dedicated project is already provisioned and the six migrations are already applied.
2. RLS is enabled on all nine Brand Engine public tables.
3. The `manage-brand-member` Edge Function is deployed with JWT verification enabled.
4. Its owner check requires a confirmed Auth user whose email exactly matches the owner email above.
5. An unauthenticated function request previously returned HTTP 401 as expected.
6. Supabase's latest issue check returned no current warning-level issues.

Still required after owner bootstrap:
- Verify a real owner session.
- Test owner-only invitation, role changes, permissions, deactivation and removal.
- Test each role against its intended modules and verify RLS blocks unauthorized actions.
- Verify the private Storage bucket and upload/download/delete behavior with a real session.
- Confirm published content is publicly readable only under the intended publication policy.

## Website configuration

`assets/brand-engine-config.js` contains only the public project URL and publishable key. These values are intended for browser use; database RLS and server-side authorization remain the security boundary. Never put a service-role or secret key in this file.

If the setup notice appears despite the public config being present, check that the Supabase JS CDN loaded and that the published config file is current.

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

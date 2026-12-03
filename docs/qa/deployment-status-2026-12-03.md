# AdLand deployment and release verification — 2026-12-03

## Publication result

PR #9, "Publish AdLand Studio ecosystem and Brand Engine foundation", was merged into `main` on 2026-12-03.

- Merge commit: `77c18a9644bfd08a3eda7666a7c6c18135a83973`
- Release branch: `release-adland-2026-12-03`
- PR #8 was closed as superseded; its changes are included in the mainline publication.
- GitHub Pages serves the published content from the repository's configured deployment.

## Live endpoint checks from ARADPC

| Endpoint | Result | Interpretation |
|---|---:|---|
| `https://aradprogramming.github.io/AdLandSite/` | HTTP 200 | Public site root responds |
| `https://aradprogramming.github.io/AdLandSite/brand-engine/` | HTTP 200 | Brand Engine route is deployed |
| `https://aradprogramming.github.io/AdLandSite/journal/` | HTTP 200 | Journal is deployed |
| `https://aradprogramming.github.io/AdLandSite/updates/` | HTTP 200 | Updates page is deployed |
| `https://aradprogramming.github.io/AdLandSite/sitemap.xml` | HTTP 200 | Sitemap is deployed |
| Brand Engine JS / CSS / public config | HTTP 200 | Required first-party assets respond |
| Vendored Supabase JS 2.120.0 | Local browser QA passed | Same-origin client bundle is pinned and hash-verified |

The live HTTP checks confirm deployment, not successful owner authentication or full browser interaction.

## CI and release validation

- Site Quality push run #129: success.
- Desktop Product Quality push run #5: success.
- Pull-request Site Quality run #128: success.
- Pull-request Desktop Product Quality run #4: success.
- Local site quality audit: 36 HTML pages, 16 manifest entries; passed.
- Local release audit: 36 pages, zero errors and zero warnings.
- Desktop product source suites: 14/14 passed; JavaScript syntax checks passed.
- Local HTTP smoke test returned 200 for root, Brand Engine, Journal, brand config and signature CSS.
- Public secret-pattern scan found no known service-role, API secret, GitHub token or similar patterns in tracked release files.

Two Roshd build workflow runs associated with the main merge commit reported `failure` with zero jobs returned by the GitHub Actions API and no job-level logs. They are separate from the passing site and desktop-source quality workflows. Their cause is unresolved; do not describe them as successful app builds. The AniDiary Windows release run was still in progress at the last check, while its macOS run was cancelled.

## Brand Engine backend and owner access

- Dedicated Supabase project: `xbjnhryecacpxbxfxibb`, Frankfurt (`eu-central-1`), `ACTIVE_HEALTHY`.
- Six migrations applied; nine Brand Engine public tables have RLS enabled.
- Supabase security advisor: zero findings.
- Performance advisor: 12 informational unused-index findings, expected while the tables have no production data; not security warnings.
- Email authentication is enabled; sign-up is enabled; email confirmation is required.
- The Auth project currently has no confirmed owner user.
- The public Auth settings endpoint does not expose the hosted Site URL / redirect allowlist, and the available Supabase connector has no project Auth URL-configuration action. Therefore those hosted settings have not been independently changed or verified.

Before owner login, configure both Site URL and the exact Redirect URL in Supabase Dashboard → Authentication → URL Configuration:

`https://aradprogramming.github.io/AdLandSite/brand-engine/`

Then bootstrap and verify the owner account `aradprogramming@gmail.com`. Do not enable team invitations or publishing until a real owner session and role/RLS tests pass.

## Remaining non-website product gates

1. Recover KeepKit's authoritative source ZIP; the checksum sidecar is not source.
2. Harden Face2Face Electron media permission origins and perform real Windows, Android and multi-PC camera/microphone/screen-share/reconnect tests before packaging.
3. Do not expose LAN meeting hosts on port 4173 publicly without authentication, TLS/WSS, rate limits, TURN and deployment hardening.
4. AdLand Intelligence remains a chat-only local Ollama integration on ARADPC. Public remote relay is not configured, and model-driven source-change tool calling remains unverified.
5. The desktop source archives are published; they are not installers and are not represented as production-ready binaries.

## Canonical workspace backup

- Canonical root: `D:\AdLand`
- Snapshot: `D:\AdLand\07_Backups\FULL-WORKSPACE-20261202-223535\AdLand`
- Verified source/snapshot inventories match; current counts and byte totals are in snapshot-verification.json.
- The latest snapshot verification records zero missing files, extra files, size mismatches or hash mismatches.
- Private credentials and private local AI memory are excluded from the unencrypted snapshot.


## Follow-up workflow hygiene
- Narrowed `.github/workflows/build-roshd-v2.yml` push path filters to `roshd-app/**` and the Roshd project icon only. Website-only edits under `roshd/` and workflow-file edits no longer start a full multi-platform app build.
- The Roshd runs from the publication commit remain recorded as failures with zero jobs; this change prevents the website route from needlessly invoking that app pipeline on future site-only changes.
- AniDiary Windows build completed successfully, its macOS build was cancelled, and the release job was skipped because both platform jobs are required.
## Brand Engine startup reliability fix — 2026-12-03
- The console previously loaded Supabase JS from jsDelivr during startup. The browser smoke test on ARADPC could not load that external script reliably, leaving the auth view uninitialized even though the public page and config responded.
- Replaced the external dependency with a same-origin vendored @supabase/supabase-js 2.120.0 UMD bundle (222,811 bytes) and included the MIT license and package provenance.
- Vendored bundle SHA-256: 41D8BB734A812C41B876A55BEB410FE817B5F3910EFFA2C0CAE5199EFDD1E474.
- Added scripts/brand_engine_asset_audit.py and a Site Quality CI step to enforce the exact bundle hash, local script reference, and license/provenance files.
- Local Puppeteer smoke test over HTTP 127.0.0.1:18769: HTTP 200; real Supabase client and public config loaded; Persian RTL login screen visible; no missing images, failed requests or console errors; language toggle passed; 390px mobile viewport had no horizontal overflow.
- Site Quality: passed (36 pages, 16 manifest entries); Release Audit: passed (36 pages, zero errors/warnings); Desktop product tests: 14/14 passed.
- Owner authentication remains a separate release gate: hosted Auth Site URL/redirect allowlist and first confirmed owner account still require setup. No owner email was triggered and no user credentials were handled.## Editorial approval and publishing controls — 2026-12-03
- Added role-aware content actions to Brand Engine: approvers can approve draft/in-review/scheduled items without edit/delete controls; publishers can publish approved items once their scheduled time is due; managers retain edit/delete controls.
- Status changes update only status and updated_at. The existing database trigger in migration 202612020003_content_approval_workflow.sql verifies approval/publishing permissions and blocks approvers/publishers from modifying article content.
- The publish action is hidden for future-dated items. There is no background auto-publisher configured; a publisher must trigger the action when the scheduled time arrives.
- Browser role smoke tests with isolated mock data passed: approver can approve without edit/delete; publisher can publish an approved item without edit/delete; future-dated approved content exposes no publish action. Zero browser console errors.

## Final public deployment verification — 2026-12-03

- Website release: PR #12 merged into main as d974fd6a2a3cf41c6221e042e8469f73f9a9ceb2.
- Public Brand Engine HTML, app JS, CSS, public Supabase config and same-origin Supabase JS 2.120.0 bundle return HTTP 200. No external Supabase CDN remains in the Brand Engine page.
- Live bundle SHA-256: 41D8BB734A812C41B876A55BEB410FE817B5F3910EFFA2C0CAE5199EFDD1E474; it matches the reviewed local artifact.
- Live browser test: HTTP 200; real Supabase client/config loaded; login screen and logo visible; no failed assets or console/page errors. Language toggle and 390px mobile layout passed with no horizontal overflow.
- Site Quality push run #135 and PR #12/#13 audits passed. Desktop product source suites remain 14/14 passed.
- Separate non-site workflows: Roshd runs #228 and #248 reported failure with zero jobs returned by the Actions API; AdLand macOS Editions run #406 was cancelled. These do not affect the deployed static website or passing Site Quality workflow and are not represented as successful product builds.
- Canonical full workspace snapshot is SHA-256 verified. Current file counts, byte totals, comparison counts and mismatch results are recorded in D:\AdLand\07_Backups\FULL-WORKSPACE-20261202-223535\snapshot-verification.json.
- Owner authentication remains pending until the hosted Supabase Auth Site URL / redirect allowlist are configured and the owner email is confirmed. No owner email was sent during this deployment.


## Latest user-confirmed Auth setup — 2026-12-03
- User reports that Supabase Dashboard → Authentication → URL Configuration was saved with both Site URL and Redirect URL set to https://aradprogramming.github.io/AdLandSite/brand-engine/.
- User confirms the public Brand Engine page opens. This is a user-reported page-load confirmation, not an independently repeated browser test in this update.
- Real owner authentication remains pending. Do not send the owner email or create/confirm the account without explicit user authorization. After authorization, verify email confirmation, owner session, owner-only member management, role permissions, RLS and private Storage.

## Owner OTP bootstrap correction ? 2026-12-03
- The owner-only passwordless bootstrap now uses Supabase signInWithOtp with shouldCreateUser enabled only for the fixed owner email; other addresses cannot self-register through the page.
- Static source audit now enforces this path and rejects the previous auth.signUp-without-password fallback.
- User confirmed hosted Auth Site URL and Redirect URL are saved and explicitly authorized initiating the owner sign-in email. The code change is prepared on a feature branch; deployment and real email/session tests remain pending.

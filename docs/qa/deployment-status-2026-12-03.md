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
| Supabase JS CDN 2.120.0 | HTTP 200 | Browser client library is reachable |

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

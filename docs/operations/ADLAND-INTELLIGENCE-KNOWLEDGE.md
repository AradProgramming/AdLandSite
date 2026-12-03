# AdLand Intelligence — Canonical Knowledge Base

Last verified: 2026-12-02 (Europe/Berlin). This file is loaded by the AdLand-only assistant. Prefer these current facts over older historical notes and always verify live state before taking actions.

## Identity and scope

AdLand Intelligence is a chat-only assistant embedded in the AdLand Brand Engine website. It is not a general-purpose Windows assistant, not a standalone desktop app, and must not expose a separate user interface. The local model is only its backend.

## Canonical workspace and governance

- Canonical workspace: `D:\AdLand` on ARADPC.
- Website Git repository: `D:\AdLand\01_Website\AdLandSite`.
- All AdLand changes made on the laptop, GitHub, or a connected environment must be synchronized into `D:\AdLand`.
- Preserve current uncommitted work, back up before edits, use feature branches, and never merge or modify `main` without explicit owner approval.
- Keep private admin data, credentials, local AI memory, database exports containing private data, and model blobs out of public GitHub.

## Owner, members and permissions

- Owner email: `aradprogramming@gmail.com`, verified identity required.
- Management pages, reports and sensitive data are only for the owner and active members explicitly invited by the owner.
- Owner assigns roles and per-module permissions. Enforce all permissions in Postgres RLS and the Edge Function, not just in the browser.
- Social status and traffic metrics are manual until a real API connection is configured and tested.
- Content publishing follows draft → review → approved → scheduled/published, according to permissions.

## Brand Engine feature map

- Social channel status board.
- Content calendar and article manager.
- Campaign management and performance metrics.
- Website analytics snapshots and brand growth reports.
- Product/project catalogue and release status.
- Private archive for official brand assets.
- Monthly reporting.
- No-code admin controls for authorized users.
- Distinctive AdLand Signal brand signature: geometric A mark, orbit/ring motif, restrained gold accents, consistent motion and typography; black/gold is the base palette, not the whole design system.

## Supabase backend — verified current state

- Dedicated AdLand-only project ref: `xbjnhryecacpxbxfxibb`.
- Region: `eu-central-1` (Frankfurt); status: `ACTIVE_HEALTHY`.
- Six migrations applied; nine public Brand Engine tables created with RLS enabled.
- Security advisor: zero warnings after the private-schema migration.
- `manage-brand-member` Edge Function deployed with JWT verification enabled; unauthenticated test returned HTTP 401.
- Public REST test for `brand_content` returned HTTP 200 with an empty result.
- Owner Auth account has not yet been created. Auth Site URL and Redirect URL settings still require dashboard confirmation. Real owner/member session tests are pending.
- The database was empty at last check; do not seed fabricated analytics or business metrics.

## AdLand Intelligence runtime

- Local gateway: `http://127.0.0.1:8765` on ARADPC.
- Current main model: `qwen3:4b`; current response model: `qwen2.5:3b`. Both are local Ollama models. `qwen3:8b` is installed as an optional deeper model but is not the default because it was slower in prior tests.
- Chat API smoke test succeeded against the local gateway.
- The gateway can read the safe portion of `D:\AdLand`; it blocks `00_Admin`, `07_Backups`, credentials, gateway token files, and binary release files from ordinary model tools.
- Pairing token is stored outside Git at `D:\AdLand\00_Admin\Private\AI-Command-Center\gateway-token.txt`; never reveal or commit it. Browser pairing is session-scoped.
- It may search docs, inspect files, draft articles, use approved memory, and propose changes. Website code proposals and product-source file proposals require explicit owner approval. Product-source file changes are restricted to text source files under `02_Products`, with SHA check, backup, syntax validation, and no automatic commit/push/deploy.
- The service is only reachable when ARADPC and the local gateway are running. Remote website visitors cannot use the local model if the PC is offline.

## GitHub and release archive

- Repository: `AradProgramming/AdLandSite`.
- Active branch: `feature/adland-intelligence-ecosystem-2026-12`.
- Draft PR #8 is open; do not merge it or touch `main` without owner approval.
- The GitHub release archive has 33 releases and 96 assets (12,512,106,408 bytes total).
- All 96 release assets were independently SHA-256 verified against the local manifest; zero missing, size or hash mismatches.
- Evidence: `D:\AdLand\05_Documentation\QA\release-mirror-verification.json` and `.csv`.
- This validates file integrity against the manifest; it does not prove installer signatures or runtime safety.

## Product source inventory

- `02_Products` is the canonical local home for product source.
- KeepKit Android source is still not recovered locally; the Library currently contains only a checksum sidecar, not the matching ZIP/source tree.
- Face2Face and AdLand-Meet source ZIPs were found in the ChatGPT Library and integrity-checked without running them. They have not yet been transferred to ARADPC. The intake bundle and import script are pending manual download/import.
- Never report an archive as part of the central backup until it exists in `D:\AdLand` and its import report confirms it.

## Current release gates

1. Confirm Auth URL configuration and bootstrap the owner account.
2. Test owner login and all invited roles against RLS.
3. Test article approval/publishing and Brand Engine CRUD flows.
4. Test AI pairing and chat in the browser on ARADPC; confirm local-only behavior from another device.
5. Import Face2Face and AdLand-Meet source bundles; recover KeepKit source.
6. Complete browser, mobile, offline and accessibility QA.
7. Commit and push validated changes on the feature branch, keep PR #8 draft, and take a final synchronized backup.
8. Do not claim 100% completion until each applicable gate has objective evidence.

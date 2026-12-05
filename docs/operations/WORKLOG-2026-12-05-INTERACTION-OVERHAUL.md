# AdLand worklog — interaction overhaul + OMEGA project microsite
Date: 2026-12-05

## Workspace and Git safety
- Canonical workspace: `D:\AdLand`
- Website repository: `D:\AdLand\01_Website\AdLandSite`
- Current branch: `feature/full-visual-interaction-overhaul-20261205`
- Upstream review commit before this continuation: `7cffa7133e3a7b69f5fe450835d8f6d67cc76436`
- Main remains untouched; PR #16 is still the review path.
- Pre-OMEGA modified source files and key homepage/release/QA files were copied to `D:\AdLand\07_Backups\WEBSITE-INTERACTION-OVERHAUL-20261205\before-omega-site-20261205\AdLandSite`; metadata is in `SNAPSHOT.json`.

## Main-site interaction and visual fixes already applied
- Normalized the shared/learning SFX behavior, accessibility state and language refresh; guarded Web Audio/local storage paths.
- Avoided duplicated global/local SFX event wiring and aligned floating mobile controls.
- Removed Journal's blocking third-party deferred script; load the pinned SDK lazily only for its published-content path.
- Fixed Face2Face orbital sizing and AniDiary's clipping/overflow at desktop, tablet and laptop sizes.
- Introduced 360px-specific homepage header spacing.
- Added repeatable Chrome QA coverage for six viewport classes and for SFX, language, nav overlap, floating control overlap, image/network/script failures, homepage interactions and now the mobile quick-command menu path.

## OMEGA project page and homepage integration
- Created `omega/index.html`, `omega/omega.css`, `omega/omega.js`.
- Created isolated homepage spotlight styling in `assets/adland-omega-project.css`.
- Added OMEGA link to main homepage navigation/footer and a featured OMEGA panel in the homepage Studio section.
- Added a Quick Commands option inside the mobile hamburger menu and preserved the existing command palette behavior; OMEGA appears in command-palette navigation.
- Added the OMEGA route, styles, script and homepage spotlight stylesheet to the offline service-worker shell; cache is now `adland-studio-shell-v34`.
- Added the canonical OMEGA URL to `sitemap.xml` with repeatable script `scripts/add_omega_sitemap_entry.py`.
- CI runs `scripts/omega-page-regression.test.cjs` as a new site-quality step.
- OMEGA remains a project overview in active development, not one of the 16 released/catalogued products. No public installer link or false live-runtime claim was added.

## OMEGA project facts and trust boundaries
The page was written from the local OMEGA repository documentation, not assumed capabilities. It distinguishes local model, memory, learning, project and bounded read-only tool foundations from validation work and future roadmap.
- Local providers named: Ollama, LM Studio, llama.cpp server and LocalAI.
- No cloud fallback is claimed.
- Microphone and wake-word are described as opt-in and off by default.
- Sensitive actions are not advertised as unrestricted; Director tool access is described as bounded/read-only.
- Visual Idle/Listening/Thinking states are illustrative only and not connected to the desktop runtime.
- Collaboration form opens the user's email client to `aradprogramming@gmail.com`; the website doesn't send or store a message.

## Completed verification before full-site parallel sweep
- OMEGA microsite regression: 48 assertions passed (metadata, links, source-status boundaries, no fake installer/live runtime, bilingual interactions, no backend/microphone access, responsive/reduced-motion, sitemap/offline/home integration, catalogue count).
- SFX/3D regression: 98 assertions passed.
- Site quality: 38 HTML pages, 16 manifest entries, passed.
- Site release audit: 38 pages; zero errors and zero warnings.
- SEO audit: 32 indexable pages, 32 sitemap entries, zero errors.
- Offline navigation test passed.
- Brand Engine pinned Supabase JS integrity/licence audit passed.
- Focused homepage + OMEGA Chrome audit: 12 route/viewport checks across 360, 390, 768, 1024, 1440 and 1920; no root overflow, JS exception, local HTTP failure, broken image, unlabeled control, SFX failure/missing control, floating/nav overlap, language failure, mobile quick-command failure or tested interaction failure.
- Homepage + OMEGA screenshot capture audit: 4 checks at mobile and desktop with zero automated failures and no screenshot capture failures.
- Visual screenshots manually reviewed: mobile homepage, mobile OMEGA, desktop homepage, desktop OMEGA. The first mobile header was simplified; quick commands moved into the hamburger menu and have an explicit behavior test.
- JavaScript syntax checks, Python sitemap script byte compilation, and `git diff --check` passed (Git reports only expected line-ending conversion warnings).

## Full-site browser audit — verified complete
Three independent Chrome 158 passes completed successfully:
- Mobile (360 / 390): 36 routes × 2 = 72 checks.
- Tablet/laptop (768 / 1024): 36 routes × 2 = 72 checks.
- Desktop/wide (1440 / 1920): 36 routes × 2 = 72 checks.
Combined: **36 routes × 6 viewport sizes = 216 checks**.
All summary arrays are empty: no overflow, JavaScript exceptions, failed local HTTP requests, broken images, unlabelled visible buttons, SFX failures/missing controls, floating-control overlaps, mobile quick-command failures, navigation overlaps, language failures or tested interaction failures.
Evidence JSON reports are in `D:\AdLand\05_Documentation\QA\interactive-audit-*`.

## Not verified / remaining
- Manual visual review of all routes in both languages and all viewports remains outstanding.
- Physical-device testing, Lighthouse/Core Web Vitals and a full WCAG 2.2 AA audit are not complete.
- Brand Engine live owner/member roles and RLS verification remain separate.
- Social OAuth, live analytics, remote AdLand Intelligence gateway and automated publishing are not connected/verified.
- Product signing/install verification and platform release checks remain separate.
- Roshd build workflows previously failed without job-step details; keep as a separate unresolved CI issue until directly verified.
- OMEGA microphone live-device acceptance, natural voice quality, final voice response latency and other roadmap items are not represented as fully released.

## Git, CI and release state
- Commit `6865494ab62522ea62c090a8e07d5ec0b00ae19e` was pushed to `origin/feature/full-visual-interaction-overhaul-20261205`.
- Local HEAD matches origin feature branch and the working tree is clean.
- PR #16 is open and GitHub reports it mergeable: https://github.com/AradProgramming/AdLandSite/pull/16
- GitHub Actions `Site quality` passed for both push and PR events, including the OMEGA page regression test.
- The two Roshd workflows reported failure with zero GitHub jobs returned; this remains an unresolved, separate CI issue.
- Main remains at `8899ba292e0f138432099624eed0a61d46c65519`; no merge, reset, rebase or force-push occurred.
- GitHub Pages has not been deployed. Only a verified future merge and deployment may be described as production publication.

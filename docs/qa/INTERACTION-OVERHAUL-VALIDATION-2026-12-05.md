# AdLand — Interaction & visual QA pass
Date: 2026-12-05
Repository: `AradProgramming/AdLandSite`
Workspace: `D:\AdLand\01_Website\AdLandSite`
Branch: `feature/full-visual-interaction-overhaul-20261205`
Base commit: `8899ba292e0f138432099624eed0a61d46c65519`
Commit: `7cffa7133e3a7b69f5fe450835d8f6d67cc76436`
Pull request: https://github.com/AradProgramming/AdLandSite/pull/16

## Scope of this pass
This is an engineering and interaction pass on top of the existing site redesign. It is not a claim that every route has received a completely new visual concept. The work focused on the SFX control contract, 3D rendering regressions, floating controls, Journal resilience, responsive defects, browser QA coverage, and cache/offline consistency.

## Changes implemented
- Reworked the learning-route runtime into readable, guarded code. The SFX toggle now uses the shared AdLand control styling, persists the canonical `adland-sfx` preference, exposes `aria-pressed` and an accessible name, updates its label when language changes, and safely handles browsers where storage or Web Audio is unavailable.
- Normalized the mobile placement of SFX, help, and share controls to avoid overlapping fixed controls. Global SFX now refreshes its label when the document language changes.
- Prevented the ecosystem sound handler from layering a second pointer listener on routes that already own a local SFX engine.
- Made Journal's Supabase SDK optional and on-demand instead of blocking page interaction behind a third-party deferred script. Journal language switching no longer waits for that optional network request; published content still requires the configured Supabase source.
- Corrected the Face2Face orbital ring width so the decorative 3D ring respects the visual container at tablet sizes.
- Bumped first-party CSS/JS cache versions and the service-worker shell cache; added signature styles/scripts to the offline shell.
- Added a repeatable browser visual audit, a 92-assertion static SFX/3D regression test, and cache-version helper scripts. CI now runs the SFX/3D regression suite.

## Verification evidence
### Browser visual audit
File: `D:\AdLand\05_Documentation\QA\interactive-visual-audit-2026-12-05.json`

- Browser: Chrome 158.0.8127.37
- Routes discovered and checked: 35
- Viewports: 360, 390, 768, 1024, 1440, and 1920 px
- Total route/viewport checks: 210
- Root viewport overflow: 0
- JavaScript exceptions: 0
- failed HTTP requests: 0
- broken images: 0
- unlabeled visible buttons: 0
- SFX state/toggle failures: 0
- missing SFX controls: 0
- floating control overlaps: 0
- language toggle failures: 0
- tested interactive-feature failures: 0

The homepage interaction probe confirmed a 16-product catalogue, filter (2 visible), search (1 matching result), reset (16 restored), comparison (5 rows), command palette (1 result), diagnostics (7 checks), motion toggle, and three distinct 3D orbital transforms.

### Focused post-fix checks
- `focused-sfx-layout-language-audit-v3-2026-12-05.json`: Journal + Face2Face, mobile 360 and tablet 768; 14 checks, all summary categories empty.
- `focused-global-sfx-language-audit-2026-12-05.json`: Promo, Updates, Support, Roshd; mobile 360 and tablet 768; 8 checks, all summary categories empty.
- `node scripts/sfx-3d-regression.test.cjs`: passed, 92 assertions.
- JavaScript syntax checks for the modified runtime, Journal and audit scripts: passed.
- `python scripts/site_quality.py`: passed; 37 HTML pages, 16 manifest entries.
- `python scripts/site_release_audit.py`: 37 pages; zero errors and zero warnings.
- `python scripts/seo_release_audit.py`: passed; 31 indexable pages, 31 sitemap entries, zero errors.
- `node scripts/service_worker_offline_test.cjs`: passed; cached navigation is preserved and uncached routes receive the offline page.
- `python scripts/brand_engine_asset_audit.py`: passed; pinned same-origin Supabase JS asset, MIT licence and SHA-256 verified.
- `git diff --check`: passed. Git emitted only line-ending conversion warnings for two edited text files.
- GitHub Actions `Site quality`: passed for both push and PR events, including the new SFX/3D regression step.
- GitHub compare: feature branch is 1 commit ahead of `main`, 0 commits behind; 51 files changed.

## Explicitly not verified / remaining gates
- No manual screenshot-by-screenshot creative review of all 35 routes was completed in this pass.
- No Lighthouse/Core Web Vitals run and no physical-device test were completed.
- The automated accessibility checks are a smoke test, not a full WCAG 2.2 AA audit.
- Brand Engine still needs real owner/member sessions and role/RLS authorization tests.
- Social account OAuth, analytics providers, AdLand Intelligence remote gateway, and any automated publishing remain unverified and must not be presented as connected.
- Product signing/install verification and platform-specific release checks are outside this pass.
- Two Roshd Actions workflows (`build-roshd.yml` and `build-roshd-v2.yml`) reported failure for this push. GitHub returned zero jobs for each run, so no job-step logs were available to identify the cause. The separate Site quality workflow passed; the Roshd workflow failure is a separate unresolved CI issue.

## Git, PR and deployment state
- Working branch: `feature/full-visual-interaction-overhaul-20261205`
- Commit: `7cffa7133e3a7b69f5fe450835d8f6d67cc76436`
- The local branch and `origin/feature/full-visual-interaction-overhaul-20261205` match; working tree is clean.
- PR #16 is open and GitHub reports it mergeable. It has not been merged.
- `main` remains at `8899ba292e0f138432099624eed0a61d46c65519`; no main reset, rebase or force-push occurred.
- GitHub Pages was not deployed by this pass.
- Backup copy (excluding `.git` and `node_modules`): `D:\AdLand\07_Backups\WEBSITE-INTERACTION-OVERHAUL-20261205\before-next-pass\AdLandSite`
- Backup metadata: `D:\AdLand\07_Backups\WEBSITE-INTERACTION-OVERHAUL-20261205\before-next-pass\SNAPSHOT.txt`

## Continuation and superseding full-site result — OMEGA + main-site work
This section records the later continuation on the same feature branch; the earlier 35-route / 210-check section above is historical and is superseded by the full 36-route run below.

### OMEGA project microsite
- New bilingual, English-first project overview: `omega/index.html`, `omega/omega.css`, `omega/omega.js`.
- Jarvis-inspired original Arc-Reactor command UI; no movie voice or character identity is copied.
- Includes vision, capabilities, architecture, safety/privacy boundaries, development status, roadmap, questions and a collaboration inquiry flow.
- The inquiry prepares an email to `aradprogramming@gmail.com` in the user's own mail application. No server submission or stored inquiry is claimed.
- UI preview modes are explicitly illustrative and do not claim a live connection to the local OMEGA app.
- Source-grounded status distinguishes implemented project foundations, runtime validation, and future roadmap.
- OMEGA is intentionally not an entry in the public product/install manifest; the existing catalogue remains 16 items.

### Main AdLand homepage integration
- Homepage navigation, Studio spotlight and footer link to the OMEGA project.
- Quick Commands has a mobile-menu entry that invokes the existing command palette.
- OMEGA was added to the homepage command palette; the Contact command target was corrected to the real `#command` section.
- The homepage stays the primary AdLand entry point; OMEGA is a dedicated project microsite, not a replacement for the main site.
- The service-worker shell cache was advanced to `adland-studio-shell-v34` and includes OMEGA assets.

### Final static and browser evidence
- OMEGA project regression: 48 assertions passed.
- SFX / 3D regression: 98 assertions passed.
- Site quality: 38 HTML pages, 16 manifest entries, passed.
- Release audit: 38 pages, 0 errors, 0 warnings.
- SEO: 32 indexable pages, 32 sitemap entries, 0 errors.
- Offline navigation test passed.
- Brand Engine pinned Supabase JS integrity/licence audit passed.
- Full Chrome sweep: 36 routes × 6 viewports = **216 checks** across 360, 390, 768, 1024, 1440 and 1920 px.
- The three full audit summaries had no overflow, JS exception, failed HTTP request, broken image, unlabelled visible button, SFX failure/missing control, floating-control overlap, mobile quick-command failure, navigation overlap, language failure, or tested interaction failure.
- Mobile / desktop homepage and OMEGA screenshot capture: 4 checks, no screenshot failures; visual review performed.

### Full audit evidence files
- `D:\AdLand\05_Documentation\QA\interactive-audit-mobile-2026-12-05.json `
- `D:\AdLand\05_Documentation\QA\interactive-audit-tablet-laptop-2026-12-05.json `
- `D:\AdLand\05_Documentation\QA\interactive-audit-desktop-wide-2026-12-05.json `
- OMEGA site detail and project status: `D:\AdLand\05_Documentation\QA\OMEGA-PROJECT-WEBSITE-2026-12-05.md`

### Git, CI and release boundary
- Commit: `6865494ab62522ea62c090a8e07d5ec0b00ae19e`.
- Branch: `feature/full-visual-interaction-overhaul-20261205`.
- Local HEAD and origin feature branch match; working tree is clean.
- PR #16 is open, targets `main`, and GitHub reports it mergeable.
- GitHub Actions `Site quality` passed on both push and pull-request events, including the OMEGA project regression step.
- The two Roshd build workflows (`build-roshd.yml`, `build-roshd-v2.yml`) failed, but GitHub returned zero jobs for both; the cause remains unresolved.
- `main` remains at `8899ba292e0f138432099624eed0a61d46c65519`; no merge, reset, rebase or force-push was made.
- GitHub Pages has not been deployed. The OMEGA URL is a feature-branch route and must not be described as publicly live until merge and deployment are verified.

## Repeatable commands
From the repository root:
```cmd
node scripts\sfx-3d-regression.test.cjs
node scripts\browser_visual_audit.cjs
python scripts\site_quality.py
python scripts\site_release_audit.py
python scripts\seo_release_audit.py
node scripts\service_worker_offline_test.cjs
python scripts\brand_engine_asset_audit.py
```

The focused browser audit supports `AUDIT_ROUTES`, `AUDIT_VIEWPORTS`, and `AUDIT_OUTPUT` environment variables. Leave them unset to audit all discovered routes and all six viewports.

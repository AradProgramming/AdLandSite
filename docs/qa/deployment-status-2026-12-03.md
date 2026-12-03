# AdLand deployment and release-path check — 2026-12-03

## Public endpoint checks from ARADPC

| Endpoint | Result | Interpretation |
|---|---:|---|
| `https://aradprogramming.github.io/AdLandSite/` | HTTP 200 | Public site root responds |
| `https://aradprogramming.github.io/AdLandSite/index.html` | HTTP 200 | Public homepage responds |
| `https://aradprogramming.github.io/AdLandSite/brand-engine/` | HTTP 404 | Brand Engine is not deployed at this URL |
| Supabase Auth health endpoint | HTTP 401 | Expected without an API key/session; service endpoint responds |
| Supabase JS CDN 2.120.0 | HTTP 200 | Browser client library is reachable from ARADPC |

The repository default branch is `main`. The current AdLand feature branch is not merged into main. The public repository's main branch does not contain `brand-engine/index.html`. The Pages source setting itself was not accessible through the available read-only GitHub endpoint, so this report does not assert the exact Pages source configuration.

## Git branch / deployment dependency

- `main` is the common ancestor of `feature/ecosystem-pulse-keepkit` and the AdLand feature branch.
- `feature/ecosystem-pulse-keepkit` is 21 commits ahead of main.
- `feature/adland-intelligence-ecosystem-2026-12` is 26 commits ahead of main and five commits ahead of the ecosystem branch.
- PR #8 is currently Draft and targets `feature/ecosystem-pulse-keepkit`, not main.
- A local preview of cherry-picking the five AdLand commits directly onto main encountered conflicts in `index.html`, `sitemap.xml`, `sw.js`, and `updates/index.html`. The cherry-pick was aborted, the temporary local branch was deleted, the original feature branch was restored, and main was not modified.

## CI observation

- The Site quality workflow now runs on the AdLand feature branch and on PRs targeting `feature/ecosystem-pulse-keepkit`.
- Both latest Site quality runs passed: one `push` run and one `pull_request` run; each completed its single `audit` job successfully.
- A separate Roshd build workflow run still shows `failure`, but GitHub reports zero jobs and provides no job-level logs. It is not the Site quality workflow, so its cause remains unresolved and it is not counted as a passing check.

## Current verified local checks

- `scripts/site_quality.py`: passed — 36 HTML pages, 16 manifest entries, local links/assets, inline scripts and JavaScript syntax.
- `scripts/site_release_audit.py`: passed — 36 pages, zero errors and zero warnings for the checked release metadata, headings, accessible labels and links.
- Brand Engine JavaScript syntax: passed.
- Dedicated Supabase project is healthy, with six migrations applied, nine public Brand Engine tables protected by RLS, and no current warning-level Supabase issues.
- Supabase Auth currently has zero users. Owner bootstrap has not happened.

## Required release decision

Do not configure the production Auth redirect or ask the owner to sign in until the Brand Engine route is actually deployed. The release path requires an explicit decision about the earlier ecosystem branch dependency. Either publish the approved branch chain to main, or authorize a carefully reconciled mainline release branch that preserves the required ecosystem changes. Do not merge or modify main without explicit owner approval.

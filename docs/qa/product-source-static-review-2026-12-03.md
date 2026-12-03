# AdLand product source intake — verification and Windows test report

Date: 2026-12-03
Status: Imported into the canonical workspace; archive integrity, extracted content and source-level tests verified. Not a production release.

## Transfer and archive integrity
- Outer archive: `AdLand-Product-Source-Intake-2026-12-02.zip`
- Outer SHA-256: `155a3365817601da1cc5e7ff30fc803f99716d48bc8a1cb12229c0be87453fe2` — exact match on ARADPC.
- Import script: `D:\\AdLand\\08_Inbox\\Transfers\\import-source-intake.ps1`
- Import exit code: 0; report: `D:\\AdLand\\05_Documentation\\QA\\product-source-intake-import.json`
- Three embedded archives copied into product-specific Source-Archives folders and extracted. Each is marked `verified-and-imported` in the import report.
- No project code was executed by the import script. No dependency installation or installer build was run.

## Imported projects
| Project | Source location | Archive status |
|---|---|---|
| AdLand Meet | `02_Products/Desktop-Apps/AdLand-Meet/Source-Intake-2026-12-02/` | Imported; original ZIP retained |
| Face2Face (source archive) | `02_Products/Desktop-Apps/Face2Face/Source-Intake-2026-12-02/Face2Face-Windows-Source/` | Imported; original ZIP retained |
| Face2Face 1.2.0 site package | `02_Products/Desktop-Apps/Face2Face/Source-Intake-2026-12-02/Face2Face-Windows-Source-1.2.0/` | Imported; original ZIP retained |

Both Face2Face archives declare version 1.2.0. Prior static comparison found their relative files identical except `public/favicon.ico`; both originals remain preserved and neither overwrote the other.

## ARADPC / Windows verification
- Runtime: Node.js v24.22.2; npm v11.19.1.
- AdLand Meet: JavaScript syntax checks produced no errors; Node test suite 4 passed, 0 failed.
- Face2Face source archive: JavaScript syntax checks produced no errors; Node test suite 5 passed, 0 failed.
- Face2Face 1.2.0 site package: JavaScript syntax checks produced no errors; Node test suite 5 passed, 0 failed.
- Total: 14 test cases passed across the three imported source trees; 0 failures.
- No npm install, Electron build, Windows installer build, device/camera/microphone call, multi-device LAN session, firewall validation, penetration test, or public deployment test was performed.

## Security and release gates
1. These are LAN-oriented starter applications. Their host servers bind to `0.0.0.0:4173`; do not expose them directly to the public internet.
2. Room passcodes are not a replacement for user accounts, host authorization, or enterprise identity.
3. Face2Face Electron renderer settings include context isolation, sandboxing, disabled Node integration and web security. Its media permission origin checks still need tightening to the app's own trusted loopback origin before release.
4. Validate HTTPS/WSS, TURN, rate limits, connection caps, file cleanup, room authorization and privacy behavior before any public deployment.
5. Keep source archives immutable; create development branches/copies for changes. Do not create release installers until the release checklist and Windows end-to-end tests pass.
6. KeepKit source is still missing; its checksum sidecar is not the source ZIP. No KeepKit build or release is claimed.

## Next engineering steps
1. Review both apps' architecture and prepare a prioritized product backlog.
2. Harden Electron media/display-capture permission origin checks.
3. Add authenticated room ownership, host moderation, persistence, rate limits and abuse controls.
4. Validate camera/microphone, screen share, reconnects, file transfer and cleanup across Windows + Android + another PC.
5. Only then build signed/tested Windows artifacts and publish release notes.

## Website regression checks after source mirroring
- Website-only QA was explicitly scoped to the website tree; the newly mirrored desktop application source packages under `products/` are tested separately and are not miscounted as website pages.
- `scripts/site_quality.py`: passed — 36 website HTML pages, 16 manifest entries, local links/assets, inline scripts and JavaScript syntax.
- `scripts/site_release_audit.py`: passed — 36 website pages, zero errors and zero warnings; all checked titles, language attributes, viewports, descriptions, canonical URLs, headings, image alt text, control labels and link names passed.
- `git diff --check`: passed before commit.

## Archive and GitHub mirror integrity
- Recomputed SHA-256 for all three original ZIPs in the canonical `Source-Archives` folders; all three matched the import report.
- Compared every extracted source file with its GitHub mirror by relative path and SHA-256: AdLand Meet 14/14, Face2Face source archive 18/18, Face2Face 1.2.0 site package 18/18.
- Total extracted source files independently re-hashed across canonical and GitHub copies: 50; missing, extra or hash-mismatched files: 0.

## Original archive mirrors in GitHub
- All three original source ZIPs are now mirrored under `products/desktop-apps/source-archives/` as well as retained in the canonical product `Source-Archives` folders.
- The repository `.gitignore` now has narrow exceptions for only these three named source archives; ordinary ZIP/release artifacts remain ignored.
- The three GitHub archive copies were SHA-256 verified against their canonical copies and the import manifest.

## Continuous integration
- Added `.github/workflows/desktop-products-quality.yml`.
- On relevant pushes and pull requests it verifies all three source ZIPs against `source-archives/SHA256SUMS`, runs ZIP integrity checks, checks JavaScript syntax and executes all three Node test suites.

- GitHub Actions Desktop product quality PR run #2 completed successfully: all three ZIP SHA-256 checks, ZIP integrity checks, JavaScript syntax checks and all three Node test suites passed.
- GitHub Actions Site quality PR run #125 also completed successfully for the same commit.

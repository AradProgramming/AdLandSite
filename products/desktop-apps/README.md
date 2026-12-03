# AdLand desktop applications — source inventory

This directory mirrors the editable source and original source archives for AdLand desktop products. The canonical working copies and provenance archives remain under `D:\AdLand\02_Products\Desktop-Apps`.

## Product source trees

| Product | GitHub source tree | Windows Node tests |
|---|---|---:|
| AdLand Meet | `adland-meet/` | 4/4 passed |
| Face2Face | `face2face-source-archive/` | 5/5 passed |
| Face2Face 1.2.0 site package | `face2face-1.2.0-site-package/` | 5/5 passed |

## Original source archives

All three original ZIP archives are mirrored in `source-archives/` and retained in the canonical workspace. They are source-provenance archives, not release binaries. The repository's `.gitignore` contains narrow exceptions for only these three named files; other ZIPs and release packages remain ignored.

| Archive | Bytes | SHA-256 |
|---|---:|---|
| AdLand-Meet.zip | 49,063 | `1166cdc27d8761ba291885dc14c78627c8731c9915ad022fd95a8583c0d04aec` |
| Face2Face-Windows-Source-1.2.0.zip | 74,952 | `ceb6e306ffacb5906fc65cf67e3badfc40bd5351bc95da99fe303e877daef45a` |
| Face2Face-Windows-Source.zip | 121,375 | `f8677f3ddef92142b0677e69d1b35e76d2008083955da40d810de4433e322bb1` |

Outer transfer bundle SHA-256: `155a3365817601da1cc5e7ff30fc803f99716d48bc8a1cb12229c0be87453fe2`.

## Verification snapshot — 2026-12-03

- ARADPC Node.js v24.22.2 / npm v11.19.1.
- AdLand Meet: 4/4 tests passed.
- Face2Face source archive: 5/5 tests passed.
- Face2Face 1.2.0 site package: 5/5 tests passed.
- Total: 14 tests passed, 0 failed; JavaScript syntax checks passed.
- All 50 extracted source files were SHA-256 compared against their GitHub mirror; 0 mismatches.
- All three source ZIPs were SHA-256 rechecked against the import report.
- No package install, Electron build, Windows installer build, device call, or production deployment test.

## Security and release policy

- These are LAN-oriented starter applications, not public production services.
- Both hosts currently bind to `0.0.0.0:4173`. Do not expose that port directly to the public internet.
- Face2Face Electron media permission origin handling needs hardening before release.
- Review the product-specific README and `docs/qa/product-source-static-review-2026-12-03.md` before development or release.
- KeepKit source has not been recovered; its checksum sidecar is not a source archive.
- Release binaries belong in `D:\AdLand\04_Releases\Installers`, never mixed into source folders.

## Continuous integration
- Added `.github/workflows/desktop-products-quality.yml`.
- On relevant pushes and pull requests it verifies all three source ZIPs against `source-archives/SHA256SUMS`, runs ZIP integrity checks, checks JavaScript syntax and executes all three Node test suites.

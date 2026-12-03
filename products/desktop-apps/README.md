# AdLand desktop applications — source manifest

Canonical workspace: `D:\\AdLand\\02_Products\\Desktop-Apps`
GitHub mirror: `products/desktop-apps/`

## Imported source archives

| Product/archive | Bytes | SHA-256 |
|---|---:|---|
| AdLand-Meet.zip | 49,063 | `1166cdc27d8761ba291885dc14c78627c8731c9915ad022fd95a8583c0d04aec` |
| Face2Face-Windows-Source-1.2.0.zip | 74,952 | `ceb6e306ffacb5906fc65cf67e3badfc40bd5351bc95da99fe303e877daef45a` |
| Face2Face-Windows-Source.zip | 121,375 | `f8677f3ddef92142b0677e69d1b35e76d2008083955da40d810de4433e322bb1` |

Outer transfer bundle SHA-256: `155a3365817601da1cc5e7ff30fc803f99716d48bc8a1cb12229c0be87453fe2`.

## GitHub source mirrors

- `adland-meet/` — AdLand Meet extracted source.
- `face2face-source-archive/` — Face2Face source archive variant.
- `face2face-1.2.0-site-package/` — Face2Face 1.2.0 site package variant.

The original ZIP archives remain in the canonical ARADPC workspace under each product's `Source-Archives` folder. ZIP files are intentionally excluded from Git by the repository's `.gitignore`; extracted editable source is mirrored here.

## Validation snapshot — 2026-12-03

- ARADPC Node.js v24.22.2 / npm v11.19.1.
- AdLand Meet: 4/4 tests passed.
- Face2Face source archive: 5/5 tests passed.
- Face2Face 1.2.0 site package: 5/5 tests passed.
- No package install, Electron build, installer build, real device call, or production deployment test.
- See [product source QA report](../../docs/qa/product-source-static-review-2026-12-03.md) for security risks and release gates.

## Security boundary

These are LAN-oriented starter applications, not public production services. Both hosts currently bind to `0.0.0.0:4173`. Do not expose that port directly to the internet. Face2Face's Electron media permission origin handling needs hardening before release.

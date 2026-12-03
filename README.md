<div align="center">

<img src="assets/logo/adland-logo-transparent.svg" width="104" alt="AdLand Studio">

# AdLand Studio

### Creativity : Unlimited

**An independent software studio building focused desktop tools, creative utilities and digital experiences.**

[Visit the website](https://aradprogramming.github.io/AdLandSite/) · [Explore all products](https://aradprogramming.github.io/AdLandSite/#apps) · [Browse the roadmap](IDEAS-100-WEBSITE-AND-ECOSYSTEM.md)

![Site quality](https://github.com/AradProgramming/AdLandSite/actions/workflows/site-quality.yml/badge.svg)
![GitHub Pages](https://github.com/AradProgramming/AdLandSite/actions/workflows/pages/pages-build-deployment/badge.svg)

</div>

---

## The studio

AdLand Studio is a connected ecosystem of software products. Each tool is designed around a clear job, with a consistent visual language, bilingual Persian/English experiences where supported, and a focus on practical everyday workflows.

The public website is a static GitHub Pages site. It includes the studio homepage, individual product pages, the product catalogue, learning paths and release information.

## Explore the product universe

| Product | What it does | Platform |
|---|---|---|
| [Nexus](https://aradprogramming.github.io/AdLandSite/nexus/) | Focus and work command center | Windows · macOS |
| [Canvas](https://aradprogramming.github.io/AdLandSite/canvas/) | Visual asset studio and moodboards | Windows · macOS |
| [Pulse](https://aradprogramming.github.io/AdLandSite/pulse/) | Live system performance telemetry | Windows · macOS |
| [Frame](https://aradprogramming.github.io/AdLandSite/frame/) | Local image workshop | Windows · macOS |
| [Atlas](https://aradprogramming.github.io/AdLandSite/atlas/) | Local file intelligence and search | Windows · macOS |
| [Forge](https://aradprogramming.github.io/AdLandSite/forge/) | JSON, text and data conversion workbench | Windows · macOS |
| [Prism](https://aradprogramming.github.io/AdLandSite/prism/) | Color and contrast laboratory | Windows · macOS |
| [Chrono](https://aradprogramming.github.io/AdLandSite/chrono/) | World clocks, stopwatch and countdown | Windows · macOS |
| [Echo](https://aradprogramming.github.io/AdLandSite/echo/) | Local voice notes and recordings | Windows · macOS |
| [Relay](https://aradprogramming.github.io/AdLandSite/relay/) | Clipboard history and instant reuse | Windows · macOS |
| [Orbit](https://aradprogramming.github.io/AdLandSite/orbit/) | App management, versions and downloads | Windows · macOS |
| [AniDiary](https://aradprogramming.github.io/AdLandSite/anidiary/) | Local-first anime journal | Windows · macOS |
| [Roshd](https://aradprogramming.github.io/AdLandSite/roshd/) | Persian-first study and planning space | Windows · macOS · Android · iOS |
| [AdLand AI Tools](https://aradprogramming.github.io/AdLandSite/ai-tools/) | Browser-first prompt, JSON, text, Base64 and Regex tools | Web |
| [Face2Face](https://aradprogramming.github.io/AdLandSite/face2face/) | Windows-first live meetings and collaboration | Windows |
| [KeepKit](https://aradprogramming.github.io/AdLandSite/keepkit/) | Offline-first private vault for belongings and documents | Android |

**16 products · one connected studio.** Availability and release status are shown on each product page and in `app-manifest.json`.

## Website capabilities

- **Bilingual experience:** Persian RTL and English LTR support.
- **Product discovery:** live search, category filters, favorites and recently opened products.
- **Product Lab:** compare up to three products side by side.
- **Quick Commands:** keyboard command palette with `Ctrl/⌘ + K`.
- **Portable preferences:** export and restore favorites and recent history as JSON.
- **Product sharing:** native share sheet where supported, with a copy-link fallback.
- **3D interface:** lightweight depth effects, glass surfaces and scroll reveals.
- **Accessibility:** keyboard navigation, visible focus states and reduced-motion support.
- **Offline-ready shell:** installable PWA with cached public pages and shared assets.
- **Local diagnostics:** browser-only self-test for page structure, assets, connectivity and runtime errors. No analytics or telemetry are sent by this check.

## Repository map

| Path | Purpose |
|---|---|
| `index.html` | Main studio homepage and product catalogue |
| `*/index.html` | Product microsites |
| `app-manifest.json` | Product versions, platforms, icons and release metadata |
| `manifest.json` | Installable web app metadata |
| `sw.js` | Offline service worker for the public website |
| `assets/adland-system.*` | Catalogue interactions, comparison, command palette, preferences and diagnostics |
| `assets/adland-ecosystem.js` | Shared product helpers, support UI and optional sound effects |
| `assets/adland-studio-3d.*` | Homepage 3D effects and motion |
| `assets/adland-universal-*` | Shared glass surfaces and accessible motion for product pages |
| `scripts/site_quality.py` | Link, asset, manifest, catalogue and script checks |
| `.github/workflows/` | Site quality and platform build workflows |

## Development and quality checks

Requirements: Python 3.10+ and Node.js 20+.

```bash
python scripts/site_quality.py
node --check assets/adland-system.js
node --check assets/adland-ecosystem.js
node --check assets/adland-studio-3d.js
```

The Site Quality workflow runs on pushes and pull requests. It checks local links and assets, catalogue/manifest consistency, PWA metadata, inline JavaScript and JavaScript syntax.

## Brand Engine and AdLand Intelligence

The repository includes the owner/team management console foundation, permission-aware UI, Supabase schema/migrations and a local AdLand Intelligence chat gateway. The gateway is designed for the owner's Windows computer and uses a locally installed Ollama model; it is not a hosted, public AI endpoint. It receives a curated AdLand knowledge context, uses qwen3:4b for tool selection and qwen2.5:3b for final responses, can inspect safe workspace files, create private article drafts, propose code changes/new pages and apply them only after explicit owner approval with backup and validation gates.

**Backend activation is pending.** The owner selected a separate dedicated Supabase project; project creation still requires organization selection and review of the quoted cost. The existing unrelated Supabase project must not receive AdLand migrations. Do not treat the static console page as a production-ready management system until Auth, RLS, Storage, Edge Functions and multi-account permission tests pass.

See the Ecosystem Operations document for source, privacy and release rules.

## Release notes

- **KeepKit:** the supplied v1.0.0 APK/AAB are unsigned release artifacts. Public downloads remain disabled until a signed, validated release is available.
- **Face2Face:** a Windows-first source project and build guide are documented on its product page. A signed public installer is not currently published.
- **Roshd:** platform builds are handled by dedicated Flutter workflows; their current CI status should be checked in the Actions tab before treating a build as release-ready.

## Brand film

The [AdLand Studio promo page](https://aradprogramming.github.io/AdLandSite/promo/) presents the studio and its product universe.

- Master: 35 seconds · 1920×1080 · 60 fps · H.264 + AAC.
- Mobile stream: 720p at 60 fps, selected for narrower screens.

## Roadmap and contribution

- [100 ideas for the website and ecosystem](IDEAS-100-WEBSITE-AND-ECOSYSTEM.md)
- [Face2Face feature roadmap](face2face/)

Before publishing, validate the site and confirm that no credentials, signing keys, local certificates or private customer data are included. Never commit production signing keys or secrets.

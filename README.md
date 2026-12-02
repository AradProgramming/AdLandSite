# AdLand Studio — Website and app catalogue

Public site: https://aradprogramming.github.io/AdLandSite/

This repository contains the bilingual Persian/English AdLand Studio website, product microsites, app manifest, app assets, and GitHub Actions build workflows.

## AdLand Studio brand film

- Promo landing page: [promo/](promo/) — English-first 3D CGI studio film, product catalogue, and responsive playback page.
- Brand slogan: **Creativity : Ulimited**
- Film master (35 seconds, 1920×1080, 60 fps, H.264 + AAC, motion-interpolated, electronic score and SFX, no narration): [Watch / download the MP4](https://d2ol7oe51mr4n9.cloudfront.net/user_3L5mG1wji8zJmcoSnEFi79BUGBZ/10e4ea24-1482-43f9-87ef-ead7a2deef0f.mp4)
- Mobile/low-decode stream: 720p at 60 fps, selected automatically on narrow screens in the promo player.

## Website architecture

- `index.html` — main studio homepage and product catalogue.
- `app-manifest.json` — product versions, pages, icons and release metadata.
- `assets/adland-language.js` — shared Persian/English language behavior.
- `assets/adland-ecosystem.js` — shared app experience helpers, support UI and optional sound effects.
- `assets/adland-face2face.js` — Face2Face feature panel and accessible motion polish.
- `assets/adland-system.css` / `assets/adland-system.js` — shared interface refresh, resilient logo loading, product search, favorites, recent apps, reduced-motion behavior and in-browser diagnostics.
- `assets/adland-studio-3d.css` / `assets/adland-studio-3d.js` — rebuilt 3D homepage, scroll-triggered reveals, pointer-depth interactions and lightweight ambient motion.
- `assets/adland-universal-glass.css` / `assets/adland-universal-motion.js` — shared glass surfaces and accessible scroll-triggered motion across product, learning and AniDiary renderer pages.
- `face2face/index.html` — bilingual Face2Face product page.
- `face2face/index.html` — Face2Face product page and Windows build guide. A public source bundle and prebuilt installer have not yet been published in this repository.
- `scripts/site_quality.py` — internal-link, asset, manifest and script-syntax checks.

## Local quality checks

Requirements: Python 3.10+ and Node.js 20+.

```bash
python scripts/site_quality.py
node --check assets/adland-face2face.js
node --check assets/adland-system.js
```

GitHub Actions runs the same quality checks on pushes and pull requests.

## Face2Face

Face2Face is a Windows-first desktop meeting application. It includes a Node LAN host, Electron desktop shell, room and chat signaling, WebRTC media, device controls, optional sound cues, screen sharing, and file/code sharing. It is intended for small trusted local-network meetings; zero latency is not guaranteed and the GitHub Pages website does not host a running call server.

A Windows source ZIP was generated and is available as a separate conversation attachment, but has not been uploaded into this repository. On Windows, the included source project can be built with Node.js 20+ using `launch-windows.bat` or `build-windows.bat`; a prebuilt signed installer has not been published here.

## Roadmaps

- `IDEAS-100-WEBSITE-AND-ECOSYSTEM.md` — 100 new ideas across the site, apps, accessibility, performance, security and release engineering.
- [Face2Face feature roadmap](face2face/).

## Publishing

The site is published using GitHub Pages from the repository. Keep asset paths relative or prefixed for the `/AdLandSite/` project path. Do not publish credentials, signing keys, local certificates or private customer data.

## AdLand system refresh

The homepage includes a browser-only self-test (also available from the navigation health control), product search, category filters, favorites and recently opened products. Preferences are stored only in the current browser. Brand marks use an SVG-first loading path with a second local SVG and inline-vector fallback; the PWA manifest contains distinct SVG and PNG icon entries. The self-test reports page structure, logo rendering, core script references, image loading, network state and runtime errors without sending telemetry.

## KeepKit — Android preview

- Product page: [KeepKit](https://aradprogramming.github.io/AdLandSite/keepkit/)
- Purpose: private, local-first inventory for belongings, receipts, warranties, maintenance history and attachments.
- Architecture: Kotlin, Jetpack Compose, Room, Hilt, DataStore, WorkManager, CameraX and on-device ML Kit OCR.
- Privacy direction: records and attachments are intended to remain in the app's private device storage; the app is designed to work offline.
- Release status: **Preview — public download is not enabled yet.** The submitted APK/AAB are unsigned, and the uploaded source archive is missing the MainActivity source referenced by the manifest. A signed build and a complete source tree must pass build, lint and device smoke tests before a public download is offered.

## Repository and public-site visibility

This repository currently contains the GitHub Pages publishing source and is public. On GitHub Free, changing this repository to private automatically unpublishes its GitHub Pages site. Keep it public until the site is moved to a separate public deployment (for example, a static-hosting service connected to a private source repository), then switch the source repository to private only after the new deployment is verified. Never place secrets, signing keys or private data in the public repository.

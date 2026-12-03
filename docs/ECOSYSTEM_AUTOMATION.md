# AdLand Studio ecosystem automation

Updated: 2026-12-02

## Release Radar

The home-page Release Radar reads `app-manifest.json` from the same origin. It:

- updates each product card's displayed version from the manifest;
- adds a platform-availability badge and a tooltip with the per-platform release states;
- summarizes tracked products, available platform builds, pending releases, and builds/guides;
- reports the manifest's own `generatedAt` value;
- supports a manual refresh and retries after the browser returns online;
- keeps working with a cached manifest when the browser is offline and the service worker has a copy.

The manifest is public release metadata. The widget does not collect visitor details or send analytics.

## Release Center

The bilingual `/updates/` page presents all products and their per-platform states. Search and status filters operate locally in the browser; versions, platform states, and summary counts come from the same public manifest. It is included in the offline shell and sitemap.

## Offline shell

The service worker uses a versioned cache. During installation, each shell resource is fetched and cached independently so a single missing optional resource does not cancel the entire offline cache.

The app manifest uses network-first behavior with a cache fallback. This lets the release dashboard see new public release metadata when online while retaining the last cached manifest offline.

## Catalogue and discovery

The catalogue retains its existing local-only features: search, category filters, favorites, recently opened products, comparison, favorites import/export, and the keyboard command palette (`Ctrl+K`). The self-test checks page structure, brand assets, linked scripts, catalogue cards, image loading, network state, and runtime errors in the current browser session.

The sitemap includes the Face2Face product route.

## Privacy and limitations

- No analytics endpoint or visitor tracking is added by this release.
- The release dashboard only requests the same-origin public `app-manifest.json`.
- The support composer prepares text locally; visitors choose whether to copy it and open an official AdLand contact channel.
- GitHub Pages remains a static host. This change does not add a backend, account system, remote user-data sync, or automatic application installation.
- A browser-side release badge describes the status in the public manifest; it does not prove that a downloaded binary is signed, safe, or installed on a visitor's device.

## Validation

Before merging, validate the home page in desktop and mobile browsers, test Persian/English switching, check online/offline manifest behavior, verify that the Release Radar matches all catalogue cards, and run the existing in-page self-test. A service-worker cache refresh should be tested after deployment.

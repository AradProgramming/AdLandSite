#!/usr/bin/env python3
"""Offline SEO, social metadata, sitemap and PWA fallback release audit."""
from __future__ import annotations
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import json
import struct
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT.parent.parent / "05_Documentation" / "QA" / "seo-release-audit.json"
BASE = "https://aradprogramming.github.io/AdLandSite/"
SKIP = {".git", "node_modules", "release", "products"}

class PageMeta(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.title_parts: list[str] = []
        self.in_title = False
        self.lang = ""
        self.meta: dict[str, str] = {}
        self.links: list[dict[str, str]] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang", "")
        elif tag == "title":
            self.in_title = True
        elif tag == "meta":
            key = (a.get("property") or a.get("name") or "").lower()
            if key:
                self.meta[key] = (a.get("content") or "").strip()
        elif tag == "link":
            self.links.append(a)

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self.in_title = False

    @property
    def title(self) -> str:
        return " ".join(" ".join(self.title_parts).split())

    @property
    def canonical(self) -> str:
        return next(
            (x.get("href", "") for x in self.links
             if "canonical" in (x.get("rel") or "").lower().split()),
            "",
        )

    @property
    def noindex(self) -> bool:
        return "noindex" in self.meta.get("robots", "").lower() or "refresh" in self.meta

def main() -> int:
    errors: list[str] = []
    pages = sorted(
        p for p in ROOT.rglob("*.html")
        if not (set(p.parts) & SKIP)
    )
    indexable: dict[str, str] = {}
    title_map: dict[str, list[str]] = {}
    noindex_pages: set[str] = set()
    for page in pages:
        rel = page.relative_to(ROOT).as_posix()
        parser = PageMeta()
        parser.feed(page.read_text(encoding="utf-8"))
        if not parser.title:
            errors.append(f"{rel}: missing title")
        else:
            title_map.setdefault(parser.title.casefold(), []).append(rel)
        if parser.noindex or "renderer" in page.parts:
            noindex_pages.add(rel)
            continue
        if not parser.canonical:
            errors.append(f"{rel}: indexable page has no canonical URL")
            continue
        if not parser.canonical.startswith(BASE):
            errors.append(f"{rel}: canonical is outside the GitHub Pages base path")
            continue
        if not parser.lang:
            errors.append(f"{rel}: missing html lang")
        if len(parser.meta.get("description", "")) < 30:
            errors.append(f"{rel}: missing/short meta description")
        required = (
            "og:type", "og:site_name", "og:title", "og:description",
            "og:url", "og:image", "og:image:width", "og:image:height",
            "twitter:card", "twitter:title", "twitter:description", "twitter:image",
        )
        for field in required:
            if not parser.meta.get(field):
                errors.append(f"{rel}: missing {field}")
        if parser.meta.get("og:url") != parser.canonical:
            errors.append(f"{rel}: og:url differs from canonical")
        if parser.meta.get("og:title") != parser.title:
            errors.append(f"{rel}: og:title differs from page title")
        if parser.meta.get("og:description") != parser.meta.get("description"):
            errors.append(f"{rel}: og:description differs from meta description")
        if parser.meta.get("og:image") != parser.meta.get("twitter:image"):
            errors.append(f"{rel}: Open Graph and Twitter images differ")
        path = urlparse(parser.canonical).path
        if not path.startswith("/AdLandSite/"):
            errors.append(f"{rel}: canonical path does not include /AdLandSite/")
        else:
            local = path[len("/AdLandSite/"):]
            local_path = ROOT / local if local else ROOT / "index.html"
            if path.endswith("/") and local:
                local_path = local_path / "index.html"
            if not local_path.is_file():
                errors.append(f"{rel}: canonical path has no matching local page: {path}")
        indexable[parser.canonical] = rel

    for title, entries in title_map.items():
        if title and len(entries) > 1:
            errors.append("duplicate page title: " + ", ".join(entries))

    sitemap_path = ROOT / "sitemap.xml"
    try:
        tree = ET.parse(sitemap_path)
        locs = [
            (node.findtext("{*}loc") or "").strip()
            for node in tree.findall(".//{*}url")
        ]
        if len(locs) != len(set(locs)):
            errors.append("sitemap.xml contains duplicate URLs")
        if set(locs) != set(indexable):
            missing = sorted(set(indexable) - set(locs))
            stale = sorted(set(locs) - set(indexable))
            if missing:
                errors.append("sitemap missing canonical pages: " + ", ".join(missing))
            if stale:
                errors.append("sitemap contains non-indexable/stale pages: " + ", ".join(stale))
        for node in tree.findall(".//{*}url"):
            loc = (node.findtext("{*}loc") or "").strip()
            lastmod = (node.findtext("{*}lastmod") or "").strip()
            if not lastmod:
                errors.append(f"sitemap missing lastmod for {loc}")
            else:
                try:
                    date.fromisoformat(lastmod)
                except ValueError:
                    errors.append(f"sitemap has invalid lastmod for {loc}: {lastmod}")
    except Exception as exc:
        errors.append(f"sitemap.xml could not be parsed: {exc}")

    image = ROOT / "assets" / "social" / "adland-studio-og-2026.png"
    try:
        data = image.read_bytes()
        if data[:8] != b"\x89PNG\r\n\x1a\n":
            errors.append("Open Graph image is not a valid PNG")
        else:
            width, height = struct.unpack(">II", data[16:24])
            if (width, height) != (1200, 630):
                errors.append(f"Open Graph image dimensions are {width}x{height}, expected 1200x630")
    except OSError:
        errors.append("Open Graph image is missing")

    robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
    if "https://aradprogramming.github.io/AdLandSite/sitemap.xml" not in robots:
        errors.append("robots.txt does not reference the canonical sitemap")

    offline_path = ROOT / "offline.html"
    offline = PageMeta()
    if not offline_path.is_file():
        errors.append("offline.html is missing")
    else:
        offline.feed(offline_path.read_text(encoding="utf-8"))
        if not offline.noindex:
            errors.append("offline.html must be noindex")
        if offline.canonical:
            errors.append("offline.html must not have a canonical URL")
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    if "BASE+'offline.html'" not in sw:
        errors.append("service worker does not precache offline.html")
    if "cache.match(BASE+'offline.html')" not in sw:
        errors.append("service worker does not use offline.html as navigation fallback")

    summary = {
        "html_pages": len(pages),
        "indexable_pages": len(indexable),
        "noindex_pages": len(noindex_pages),
        "sitemap_entries": len(indexable),
        "social_preview_bytes": image.stat().st_size if image.exists() else 0,
        "errors": len(errors),
    }
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps({"summary": summary, "errors": errors}, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))
    if errors:
        print("SEO RELEASE AUDIT FAILED:")
        print("\n".join(f"- {item}" for item in errors))
        return 1
    print(f"SEO RELEASE AUDIT PASSED — {len(indexable)} canonical pages, complete social metadata, sitemap parity and offline fallback.")
    print("Report:", REPORT)
    return 0

if __name__ == "__main__":
    raise SystemExit(main())

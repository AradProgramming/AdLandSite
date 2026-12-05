#!/usr/bin/env python3
"""Insert the OMEGA canonical URL into sitemap.xml without reformatting existing entries."""
from __future__ import annotations

from pathlib import Path
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITEMAP = ROOT / "sitemap.xml"
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
OMEGA_URL = "https://aradprogramming.github.io/AdLandSite/omega/"
ANCHOR_URL = "https://aradprogramming.github.io/AdLandSite/nexus/"
LASTMOD = "2026-12-05"

source = SITEMAP.read_text(encoding="utf-8")
parsed = ET.fromstring(source)
if parsed.tag != f"{{{NS}}}urlset":
    raise SystemExit("Unexpected sitemap root; refusing to rewrite it.")

url_tag = f"{{{NS}}}url"
loc_tag = f"{{{NS}}}loc"
urls = parsed.findall(url_tag)
locations = [(node.findtext(loc_tag) or "").strip() for node in urls]

if locations.count(OMEGA_URL) > 1:
    raise SystemExit("Sitemap contains duplicate OMEGA entries; refusing to guess which to keep.")

if OMEGA_URL in locations:
    print("OMEGA sitemap entry already present; no rewrite needed.")
    print(f"Total sitemap entries: {len(urls)}")
    raise SystemExit(0)

prefix_match = re.search(r"<([A-Za-z_][\w.-]*):urlset\b", source)
prefix = prefix_match.group(1) if prefix_match else ""
q = (lambda name: f"{prefix}:{name}" if prefix else name)

block = (
    f"  <{q('url')}>\n"
    f"    <{q('loc')}>{OMEGA_URL}</{q('loc')}>\n"
    f"    <{q('lastmod')}>{LASTMOD}</{q('lastmod')}>\n"
    f"    <{q('changefreq')}>weekly</{q('changefreq')}>\n"
    f"    <{q('priority')}>0.85</{q('priority')}>\n"
    f"  </{q('url')}>\n"
)

anchor_loc = f"<{q('loc')}>{ANCHOR_URL}</{q('loc')}>"
anchor_pos = source.find(anchor_loc)
if anchor_pos >= 0:
    anchor_end = source.find(f"</{q('url')}>", anchor_pos)
    if anchor_end < 0:
        raise SystemExit("Could not locate closing nexus URL block; refusing to write.")
    insert_at = anchor_end + len(f"</{q('url')}>")
    updated = source[:insert_at] + "\n" + block.rstrip("\n") + source[insert_at:]
else:
    close_tag = f"</{q('urlset')}>"
    insert_at = source.rfind(close_tag)
    if insert_at < 0:
        raise SystemExit("Could not locate sitemap closing element; refusing to write.")
    updated = source[:insert_at] + block + source[insert_at:]

# Verify the candidate XML before replacing the source file.
candidate = ET.fromstring(updated)
candidate_urls = candidate.findall(url_tag)
candidate_locations = [(node.findtext(loc_tag) or "").strip() for node in candidate_urls]
if candidate_locations.count(OMEGA_URL) != 1 or len(candidate_urls) != len(urls) + 1:
    raise SystemExit("Candidate sitemap validation failed; original file left untouched.")

SITEMAP.write_text(updated, encoding="utf-8", newline="")
print(f"OMEGA sitemap entry inserted: {OMEGA_URL}")
print(f"Total sitemap entries: {len(candidate_urls)}")

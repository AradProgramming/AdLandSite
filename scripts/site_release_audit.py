#!/usr/bin/env python3
"""Static release-readiness audit for AdLand pages (offline and dependency-light)."""
from __future__ import annotations
import json
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT_DIR = ROOT.parent.parent / "05_Documentation" / "QA"
SKIP = {".git", "node_modules", "release", "products"}

class AuditParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = ""
        self.title_text = ""
        self.viewport = False
        self.description = False
        self.canonical = False
        self.noindex = False
        self.redirect = False
        self.h1 = 0
        self.images_missing_alt = []
        self.controls = []
        self.label_for = set()
        self.wrapped_label_depth = 0
        self.buttons_missing_names = []
        self.link_warnings = []
        self._in_title = False
        self._button = None
        self._link = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang", "")
        elif tag == "meta":
            name = (a.get("name") or "").lower()
            content = (a.get("content") or "").strip()
            self.viewport |= name == "viewport"
            self.description |= name == "description" and bool(content)
            self.noindex |= name == "robots" and "noindex" in content.lower()
            self.redirect |= name == "refresh"
        elif tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonical = bool(a.get("href"))
        elif tag == "title":
            self._in_title = True
        elif tag == "h1":
            self.h1 += 1
        elif tag == "label":
            if a.get("for"):
                self.label_for.add(a["for"])
            else:
                self.wrapped_label_depth += 1
        elif tag in {"input", "select", "textarea"}:
            if a.get("type", "").lower() not in {"hidden", "submit", "button", "reset"}:
                self.controls.append({
                    "id": a.get("id", ""),
                    "name": a.get("name", ""),
                    "explicit": bool(a.get("aria-label") or a.get("aria-labelledby")),
                    "wrapped": self.wrapped_label_depth > 0,
                })
        elif tag == "img" and a.get("alt") is None:
            self.images_missing_alt.append(a.get("src", "(unknown image)"))
        elif tag == "button":
            self._button = [a.get("aria-label", ""), a.get("title", ""), ""]
        elif tag == "a":
            self._link = [a.get("href", ""), a.get("aria-label", ""), ""]
            if a.get("target") == "_blank":
                rel = set((a.get("rel") or "").lower().split())
                if not {"noopener", "noreferrer"} <= rel:
                    self.link_warnings.append("external target=_blank missing noopener/noreferrer: " + a.get("href", ""))

    def handle_data(self, data):
        if self._in_title:
            self.title_text += data.strip()
        if self._button is not None:
            self._button[2] += data.strip()
        if self._link is not None:
            self._link[2] += data.strip()

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag == "label" and self.wrapped_label_depth:
            self.wrapped_label_depth -= 1
        elif tag == "button" and self._button is not None:
            label, title, text = self._button
            if not (label or title or text.strip()):
                self.buttons_missing_names.append("button")
            self._button = None
        elif tag == "a" and self._link is not None:
            href, label, text = self._link
            if not (label or text.strip()) and href and not href.startswith("#"):
                self.link_warnings.append("unnamed link: " + href)
            self._link = None

def main() -> int:
    pages = sorted(p for p in ROOT.rglob("*.html") if not (set(p.parts) & SKIP))
    errors, warnings = [], []
    summary = {"pages": len(pages), "missing_title": 0, "missing_lang": 0,
               "missing_viewport": 0, "missing_description": 0, "missing_canonical": 0,
               "missing_h1": 0, "images_missing_alt": 0, "unlabeled_controls": 0,
               "unnamed_buttons": 0, "link_warnings": 0, "noindex_or_redirect_pages": 0}
    details = []
    for page in pages:
        parser = AuditParser()
        rel = page.relative_to(ROOT).as_posix()
        try:
            parser.feed(page.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"{rel}: HTML read/parse failed: {exc}")
            continue
        issues = []
        if not parser.title_text.strip():
            summary["missing_title"] += 1
            issues.append("missing title")
            errors.append(f"{rel}: missing page title")
        if not parser.lang:
            summary["missing_lang"] += 1
            issues.append("missing html lang")
            errors.append(f"{rel}: missing html lang")
        if not parser.viewport:
            summary["missing_viewport"] += 1
            issues.append("missing viewport")
            errors.append(f"{rel}: missing viewport")
        if parser.images_missing_alt:
            summary["images_missing_alt"] += len(parser.images_missing_alt)
            issues.append(f"{len(parser.images_missing_alt)} images missing alt")
            errors.append(f"{rel}: images missing alt: {', '.join(parser.images_missing_alt[:4])}")
        unlabeled = [c for c in parser.controls if not c["explicit"] and not c["wrapped"]
                     and not (c["id"] and c["id"] in parser.label_for)]
        if unlabeled:
            summary["unlabeled_controls"] += len(unlabeled)
            names = [c["id"] or c["name"] or "unnamed control" for c in unlabeled]
            issues.append(f"{len(unlabeled)} unlabeled controls")
            warnings.append(f"{rel}: controls need accessible labels: {', '.join(names[:8])}")
        if parser.buttons_missing_names:
            summary["unnamed_buttons"] += len(parser.buttons_missing_names)
            issues.append(f"{len(parser.buttons_missing_names)} unnamed buttons")
            errors.append(f"{rel}: unnamed button(s)")
        if parser.link_warnings:
            summary["link_warnings"] += len(parser.link_warnings)
            issues.append(f"{len(parser.link_warnings)} link warnings")
            warnings.extend(f"{rel}: {item}" for item in parser.link_warnings[:6])
        is_non_indexable = parser.noindex or parser.redirect or "renderer" in page.parts
        if is_non_indexable:
            summary["noindex_or_redirect_pages"] += 1
        else:
            if not parser.description:
                summary["missing_description"] += 1
                issues.append("missing meta description")
                warnings.append(f"{rel}: missing meta description")
            if not parser.canonical:
                summary["missing_canonical"] += 1
                issues.append("missing canonical URL")
                warnings.append(f"{rel}: missing canonical URL")
            if parser.h1 == 0:
                summary["missing_h1"] += 1
                issues.append("no h1")
                warnings.append(f"{rel}: no h1 heading")
        if issues:
            details.append({"page": rel, "issues": issues})
    summary["errors"] = len(errors)
    summary["warnings"] = len(warnings)
    out = {"summary": summary, "errors": errors, "warnings": warnings, "details": details}
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    (REPORT_DIR / "site-release-audit.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    if errors:
        print("ERRORS:")
        print("\n".join(errors[:80]))
        return 1
    if warnings:
        print("WARNINGS:")
        print("\n".join(warnings[:60]))
    print(f"Audit report: {REPORT_DIR / 'site-release-audit.json'}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())

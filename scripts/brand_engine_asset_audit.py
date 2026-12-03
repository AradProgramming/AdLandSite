#!/usr/bin/env python3
"""Verify the pinned same-origin Supabase browser bundle used by Brand Engine."""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "brand-engine" / "index.html"
BUNDLE = ROOT / "assets" / "vendor" / "supabase-js-2.120.0.js"
LICENSE = ROOT / "assets" / "vendor" / "supabase-js-LICENSE.txt"
README = ROOT / "assets" / "vendor" / "README.md"
APP_JS = ROOT / "brand-engine" / "brand-engine.js"
WORKFLOW_MIGRATION = ROOT / "supabase" / "migrations" / "202612020003_content_approval_workflow.sql"
EXPECTED_SHA256 = "41d8bb734a812c41b876a55beb410fe817b5f3910effa2c0cae5199efdd1e474"
EXPECTED_SRC = "../assets/vendor/supabase-js-2.120.0.js"


def main() -> int:
    errors: list[str] = []
    try:
        html = HTML.read_text(encoding="utf-8")
    except OSError as exc:
        print(f"BRAND ENGINE ASSET AUDIT FAILED: cannot read HTML: {exc}")
        return 1

    script_sources = re.findall(r'<script[^>]+src="([^"]+)"', html, re.I)
    if EXPECTED_SRC not in script_sources:
        errors.append("Brand Engine HTML does not load the pinned same-origin Supabase bundle.")
    if any("cdn.jsdelivr.net/npm/@supabase/supabase-js" in src for src in script_sources):
        errors.append("Brand Engine still depends on the external Supabase CDN.")

    for path, label in ((BUNDLE, "bundle"), (LICENSE, "MIT license"), (README, "vendor README")):
        if not path.is_file():
            errors.append(f"Missing vendored {label}: {path.relative_to(ROOT)}")

    if BUNDLE.is_file():
        digest = hashlib.sha256(BUNDLE.read_bytes()).hexdigest()
        if digest != EXPECTED_SHA256:
            errors.append(f"Supabase bundle SHA-256 mismatch: {digest}")
    if LICENSE.is_file() and "MIT License" not in LICENSE.read_text(encoding="utf-8", errors="replace"):
        errors.append("Vendored Supabase license file does not identify the MIT License.")
    if APP_JS.is_file():
        app = APP_JS.read_text(encoding="utf-8", errors="replace")
        for marker in ("function canApprove(view)", "function canPublish(view)",
                       'data-transition="approve"', 'data-transition="publish"',
                       "new Date(row.publish_at).getTime()<=Date.now()",
                       "const shouldCreateUser=email===OWNER_EMAIL;",
                       "signInWithOtp({email,options:{shouldCreateUser,emailRedirectTo}})"):
            if marker not in app:
                errors.append(f"Brand Engine editorial workflow is missing required behavior: {marker}")
        if "payload={status:action==='approve'?'approved':'published',updated_at:new Date().toISOString()}" not in app:
            errors.append("Editorial transitions must update status and updated_at only.")
        if "state.db.auth.signUp(" in app:
            errors.append("Brand Engine must not use the password-required signUp fallback; owner bootstrap must use the restricted OTP path.")
    else:
        errors.append("Brand Engine application script is missing.")
    if WORKFLOW_MIGRATION.is_file():
        migration = WORKFLOW_MIGRATION.read_text(encoding="utf-8", errors="replace")
        for marker in ("brand_guard_content_workflow", "An approver can only change the status",
                       "A publisher can only publish an already-approved item"):
            if marker not in migration:
                errors.append(f"Database editorial workflow guard is missing: {marker}")
    else:
        errors.append("Database content approval workflow migration is missing.")

    if README.is_file():
        readme = README.read_text(encoding="utf-8", errors="replace")
        for marker in ("@supabase/supabase-js", "2.120.0", "MIT", EXPECTED_SHA256.upper()):
            if marker not in readme:
                errors.append(f"Vendor README is missing required provenance marker: {marker}")

    if errors:
        print("BRAND ENGINE ASSET AUDIT FAILED:")
        print("\n".join(f"- {item}" for item in errors))
        return 1
    print("BRAND ENGINE ASSET AUDIT PASSED — pinned same-origin Supabase JS 2.120.0, MIT license and SHA-256 verified.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

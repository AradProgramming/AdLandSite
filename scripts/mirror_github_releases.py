from __future__ import annotations
import concurrent.futures
import hashlib
import json
import os
import threading
import time
import urllib.request
from pathlib import Path

ROOT = Path(r"D:\AdLand")
MANIFEST = ROOT / "04_Releases" / "github-release-assets-manifest.json"
DEST = ROOT / "04_Releases" / "GitHub-Assets"
PROGRESS = ROOT / "04_Releases" / "github-release-mirror-progress.jsonl"
MAX_WORKERS = 3
CHUNK = 1024 * 1024
lock = threading.Lock()

def append_progress(row):
    with lock:
        with PROGRESS.open("a", encoding="utf-8") as f:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
        print(json.dumps(row, ensure_ascii=False), flush=True)

def download(asset):
    tag = asset["tag"]
    name = Path(asset["name"]).name
    folder = DEST / tag
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / name
    expected_size = int(asset["size"])
    expected_hash = asset.get("sha256", "").lower()
    if target.exists() and target.stat().st_size == expected_size:
        h = hashlib.sha256()
        with target.open("rb") as f:
            for chunk in iter(lambda: f.read(CHUNK), b""):
                h.update(chunk)
        actual = h.hexdigest()
        if not expected_hash or actual == expected_hash:
            return {"status": "verified-existing", "tag": tag, "name": name, "bytes": expected_size, "sha256": actual}
        target.unlink()
    part = target.with_suffix(target.suffix + ".part")
    last_error = None
    for attempt in range(1, 4):
        try:
            if part.exists():
                part.unlink()
            req = urllib.request.Request(asset["url"], headers={"User-Agent": "AdLand-Release-Archiver/1.0", "Accept": "application/octet-stream"})
            h = hashlib.sha256()
            total = 0
            with urllib.request.urlopen(req, timeout=120) as response, part.open("wb") as out:
                while True:
                    data = response.read(CHUNK)
                    if not data:
                        break
                    out.write(data)
                    h.update(data)
                    total += len(data)
            actual = h.hexdigest()
            if total != expected_size:
                raise RuntimeError(f"Size mismatch: {total} != {expected_size}")
            if expected_hash and actual != expected_hash:
                raise RuntimeError(f"SHA256 mismatch: {actual} != {expected_hash}")
            os.replace(part, target)
            return {"status": "downloaded-and-verified", "tag": tag, "name": name, "bytes": total, "sha256": actual}
        except Exception as exc:
            last_error = str(exc)
            time.sleep(attempt * 2)
    try:
        if part.exists():
            part.unlink()
    except OSError:
        pass
    return {"status": "failed", "tag": tag, "name": name, "error": last_error}

def main():
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    assets = data["assets"]
    print(f"Mirroring {len(assets)} GitHub release assets ({data['total_bytes']} bytes) with {MAX_WORKERS} workers.", flush=True)
    counts = {"downloaded-and-verified": 0, "verified-existing": 0, "failed": 0}
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        futures = [pool.submit(download, a) for a in assets]
        for future in concurrent.futures.as_completed(futures):
            result = future.result()
            counts[result["status"]] = counts.get(result["status"], 0) + 1
            append_progress(result)
    summary = {
        "repository": data["repository"],
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "expected_assets": len(assets),
        "counts": counts,
        "complete": counts["failed"] == 0 and counts["downloaded-and-verified"] + counts["verified-existing"] == len(assets),
    }
    (DEST / "MIRROR-SUMMARY.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("SUMMARY", json.dumps(summary), flush=True)
    if not summary["complete"]:
        raise SystemExit(2)

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Prove a packaged Android web bundle is THIS head's compiled frontend.

Static (pre-emulator) half of the exact-head identity test. Checks that the
web assets packaged in the APK (or the Capacitor-synced assets directory):
  1. carry <meta name="kai-jax-source-sha"> equal to the expected commit SHA;
  2. carry the apps/web source-lane marker;
  3. reference exactly the hashed entry script that this head's Vite build emitted;
  4. contain that entry script byte-identical (SHA-256) to the dist build output.
Any mismatch or missing piece fails closed (exit 1).

Usage:
  ci-verify-apk-web-identity.py <app-debug.apk | synced-public-dir> <dist-dir> <expected-sha>
"""
import hashlib
import re
import sys
import zipfile
from pathlib import Path

APK_PREFIX = "assets/public/"
LANE = "apps/web"
SCRIPT_RE = re.compile(r'<script[^>]*type="module"[^>]*src="(/assets/index-[A-Za-z0-9_-]+\.js)"')
SHA_RE = re.compile(r'<meta name="kai-jax-source-sha" content="([0-9a-f]{40})"\s*/?>')
LANE_RE = re.compile(r'<meta name="kai-jax-source-lane" content="([^"]*)"\s*/?>')


class IdentityError(Exception):
    pass


def read_packaged(packaged: Path, rel: str) -> bytes:
    if packaged.is_dir():
        f = packaged / rel
        if not f.is_file():
            raise IdentityError(f"PACKAGED_FILE_MISSING: {rel}")
        return f.read_bytes()
    try:
        with zipfile.ZipFile(packaged) as z:
            return z.read(APK_PREFIX + rel)
    except KeyError:
        raise IdentityError(f"PACKAGED_FILE_MISSING: {APK_PREFIX}{rel}")
    except zipfile.BadZipFile:
        raise IdentityError("APK_NOT_A_ZIP")


def verify(packaged: Path, dist: Path, expected_sha: str) -> dict:
    if not re.fullmatch(r"[0-9a-f]{40}", expected_sha):
        raise IdentityError("EXPECTED_SHA_NOT_FULL_40_HEX")
    dist_html = (dist / "index.html").read_text(encoding="utf-8")
    pkg_html = read_packaged(packaged, "index.html").decode("utf-8")

    m = SHA_RE.search(pkg_html)
    if not m:
        raise IdentityError("PACKAGED_SOURCE_SHA_MARKER_MISSING")
    if m.group(1) != expected_sha:
        raise IdentityError(f"PACKAGED_SOURCE_SHA_MISMATCH: {m.group(1)} != {expected_sha}")
    lane = LANE_RE.search(pkg_html)
    if not lane or lane.group(1) != LANE:
        raise IdentityError(f"PACKAGED_SOURCE_LANE_MISMATCH: {lane.group(1) if lane else None!r}")

    dist_script = SCRIPT_RE.search(dist_html)
    pkg_script = SCRIPT_RE.search(pkg_html)
    if not dist_script:
        raise IdentityError("DIST_ENTRY_SCRIPT_MISSING")
    if not pkg_script:
        raise IdentityError("PACKAGED_ENTRY_SCRIPT_MISSING")
    if pkg_script.group(1) != dist_script.group(1):
        raise IdentityError(f"PACKAGED_SCRIPT_PATH_MISMATCH: {pkg_script.group(1)} != {dist_script.group(1)}")

    rel = dist_script.group(1).lstrip("/")
    dist_hash = hashlib.sha256((dist / rel).read_bytes()).hexdigest()
    pkg_hash = hashlib.sha256(read_packaged(packaged, rel)).hexdigest()
    if pkg_hash != dist_hash:
        raise IdentityError(f"PACKAGED_SCRIPT_HASH_MISMATCH: {pkg_hash} != {dist_hash}")
    return {"sha": expected_sha, "script": dist_script.group(1), "script_sha256": dist_hash}


def main(argv):
    if len(argv) != 4:
        print(__doc__, file=sys.stderr)
        return 2
    try:
        r = verify(Path(argv[1]), Path(argv[2]), argv[3])
    except (IdentityError, OSError, UnicodeDecodeError) as exc:
        print(f"APK_WEB_IDENTITY_FAIL: {exc}", file=sys.stderr)
        return 1
    print(f"APK_WEB_SOURCE_SHA_PASS={r['sha']}")
    print(f"APK_WEB_SCRIPT_PATH_PASS={r['script']}")
    print(f"APK_WEB_SCRIPT_SHA256_PASS={r['script_sha256']}")
    print("NATIVE_RUNTIME_QUALIFIED=false")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

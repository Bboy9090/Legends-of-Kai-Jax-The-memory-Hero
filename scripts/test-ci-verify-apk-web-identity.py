#!/usr/bin/env python3
"""Positive and negative fixtures for ci-verify-apk-web-identity.py."""
import importlib.util
import tempfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("ident", HERE / "ci-verify-apk-web-identity.py")
ident = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ident)

SHA = "a" * 40
OTHER = "b" * 40
SCRIPT = "/assets/index-AbC123.js"
JS = b"console.log('this head');"


def html(sha=SHA, script=SCRIPT, lane="apps/web"):
    sha_tag = f'<meta name="kai-jax-source-sha" content="{sha}">' if sha else ""
    return (f'<html><head><meta name="kai-jax-source-lane" content="{lane}" />{sha_tag}'
            f'<script type="module" crossorigin src="{script}"></script></head></html>')


def make_dist(root: Path) -> Path:
    d = root / "dist"
    (d / "assets").mkdir(parents=True)
    (d / "index.html").write_text(html())
    (d / SCRIPT.lstrip("/")).write_bytes(JS)
    return d


def make_apk(root: Path, name: str, index: str, js: bytes = JS, script=SCRIPT) -> Path:
    apk = root / name
    with zipfile.ZipFile(apk, "w") as z:
        z.writestr("assets/public/index.html", index)
        if js is not None:
            z.writestr("assets/public/" + script.lstrip("/"), js)
    return apk


def expect_fail(apk, dist, sha, code):
    try:
        ident.verify(apk, dist, sha)
    except ident.IdentityError as exc:
        assert code in str(exc), f"expected {code}, got {exc}"
        print(f"NEGATIVE_PASS {code}")
        return
    raise AssertionError(f"expected failure {code}")


with tempfile.TemporaryDirectory() as t:
    root = Path(t)
    dist = make_dist(root)

    # positive: APK zip and synced directory
    r = ident.verify(make_apk(root, "good.apk", html()), dist, SHA)
    assert r["script"] == SCRIPT
    synced = root / "public"
    (synced / "assets").mkdir(parents=True)
    (synced / "index.html").write_text(html())
    (synced / SCRIPT.lstrip("/")).write_bytes(JS)
    ident.verify(synced, dist, SHA)
    print("POSITIVE_PASS apk+dir")

    # negatives
    expect_fail(make_apk(root, "stale.apk", html(sha=OTHER)), dist, SHA, "PACKAGED_SOURCE_SHA_MISMATCH")
    expect_fail(make_apk(root, "nomark.apk", html(sha=None)), dist, SHA, "PACKAGED_SOURCE_SHA_MARKER_MISSING")
    expect_fail(make_apk(root, "lane.apk", html(lane="frontend")), dist, SHA, "PACKAGED_SOURCE_LANE_MISMATCH")
    expect_fail(make_apk(root, "path.apk", html(script="/assets/index-Old999.js"), script="/assets/index-Old999.js"),
                dist, SHA, "PACKAGED_SCRIPT_PATH_MISMATCH")
    expect_fail(make_apk(root, "bytes.apk", html(), js=b"tampered"), dist, SHA, "PACKAGED_SCRIPT_HASH_MISMATCH")
    expect_fail(make_apk(root, "nojs.apk", html(), js=None), dist, SHA, "PACKAGED_FILE_MISSING")
    expect_fail(make_apk(root, "good2.apk", html()), dist, "f3667f8", "EXPECTED_SHA_NOT_FULL_40_HEX")
    bad = root / "bad.apk"
    bad.write_bytes(b"not a zip")
    expect_fail(bad, dist, SHA, "APK_NOT_A_ZIP")

print("APK_WEB_IDENTITY_FIXTURES_PASS")

"""Legends of Kai-Jax: The Memory Hero — Canonical 8-District 3D Action RPG Server (Mixed with MacBook PR #415 Strict Bundle Contract).

Combines:
  - Canonical 8-District 3D Three.js r187 bundle (apps/kaijax-android/dist from integration/p1p-unified-reconciliation).
  - MacBook PR #415 strict contract: rejects missing/empty index.html instead of loading fallback shells,
    returns strict HTTP 404 for missing static assets & unknown /api/* routes, and excludes unrelated system/USB endpoints.
"""
from __future__ import annotations

import mimetypes
import platform
from pathlib import Path
from flask import Flask, jsonify, send_from_directory

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("model/gltf-binary", ".glb")
mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("application/manifest+json", ".webmanifest")

STATIC_ASSET_EXTS = {
    ".js", ".mjs", ".css", ".glb", ".gltf", ".png", ".jpg", ".jpeg", ".webp",
    ".svg", ".ico", ".wasm", ".json", ".webmanifest", ".mp3", ".wav", ".ogg",
    ".woff", ".woff2", ".ttf", ".map",
}


def _resolve_canonical_bundle(bundle_root: Path) -> Path:
    """PR #415 fail-closed resolver: requires real canonical index.html, never falls back to legacy ui/ shell."""
    candidates = [
        bundle_root / "real_app",
        bundle_root.parent / "apps" / "kaijax-android" / "dist",
        bundle_root.parent / "apps" / "web" / "dist",
    ]
    for cand in candidates:
        idx = cand / "index.html"
        if idx.exists() and idx.is_file() and idx.stat().st_size > 100:
            return cand.resolve()
    raise FileNotFoundError(
        "Canonical Legends of Kai-Jax 3D game bundle (real_app/index.html or apps/kaijax-android/dist/index.html) "
        "is missing or empty. Refusing to fall back to a placeholder shell (PR #415 / ZIES v1.0)."
    )


def start_server(port: int, bundle_root: Path, meta: dict):
    app = Flask(__name__)
    spa_dir = _resolve_canonical_bundle(bundle_root)
    assets_dir = bundle_root / "assets"

    @app.route("/api/health")
    def health():
        idx = spa_dir / "index.html"
        return jsonify({
            "ok": idx.exists() and idx.stat().st_size > 100,
            "app": meta["title"],
            "mode": "canonical-game-only",
            "edition": "Next-Gen 8-District 3D Action RPG (p1p + MacBook PR #415 Strict Contract)",
            "spa_dir": str(spa_dir),
            "real_bundle": True,
        })

    @app.route("/api/platform")
    def plat():
        sys_name = platform.system().lower()
        os_key = "macos" if sys_name == "darwin" else ("windows" if sys_name == "windows" else "linux")
        return jsonify({"ok": True, "os": os_key, "mode": "canonical-game-only"})

    @app.route("/api/canon-manifest")
    def canon_manifest():
        return jsonify({"ok": True, "entries": []})

    @app.route("/api/<path:unknown>", methods=["GET", "POST", "PUT", "DELETE"])
    def api_not_found(unknown):
        return jsonify({"ok": False, "error": f"Unknown API endpoint: /api/{unknown}"}), 404

    @app.route("/_nw_assets/<path:f>")
    def nw_assets(f):
        target = (assets_dir / f).resolve()
        if str(target).startswith(str(assets_dir.resolve())) and target.is_file():
            return send_from_directory(assets_dir, f)
        return jsonify({"ok": False, "error": f"Asset not found: /_nw_assets/{f}"}), 404

    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_spa(path):
        if path:
            target = (spa_dir / path).resolve()
            if str(target).startswith(str(spa_dir)) and target.is_file():
                return send_from_directory(spa_dir, path)
            # PR #415 strict asset 404: never serve index.html for missing JS/CSS/GLB/image/asset paths!
            p_obj = Path(path)
            if path.startswith(("assets/", "models/", "audio/", "textures/", "icons/")) or p_obj.suffix.lower() in STATIC_ASSET_EXTS:
                return jsonify({"ok": False, "error": f"Missing game asset: /{path}"}), 404
        return send_from_directory(spa_dir, "index.html")

    app.run(host="127.0.0.1", port=port, debug=False, use_reloader=False, threaded=True)

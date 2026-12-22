#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Zero-Dependency Single-File Builder

Compiles modular studio department sources under src/ into a single,
offline, zero-dependency HTML deliverable at dist/metropolis-v4.html.
"""

from __future__ import annotations

import hashlib
import pathlib
import sys
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "src"
DIST_DIR = ROOT / "dist"
OUT_FILE = DIST_DIR / "metropolis-v4.html"

# Ordered manifest of department modules. Future gates (Steps 3–7) are
# intentionally absent until earlier gates are approved.
CSS_MODULES = [
    "styles.css",
]

JS_MODULES = [
    "world-contract.js",
    "atlas-2d.js",
    "hero-babel.js",
    "city-fabric.js",
    "streetscape.js",
    "kits-3d.js",
    "sim.js",
    "audio.js",
    "lookdev.js",
    "greybox.js",
    "ui-shell.js",
]


def read_text(path: pathlib.Path) -> str:
    if not path.is_file():
        raise FileNotFoundError(f"Missing required source file: {path.relative_to(ROOT)}")
    return path.read_text(encoding="utf-8")


def build() -> int:
    template_path = SRC_DIR / "template.html"
    template = read_text(template_path)

    css_chunks: list[str] = []
    for name in CSS_MODULES:
        p = SRC_DIR / name
        css_chunks.append(f"/* === {name} === */\n{read_text(p).rstrip()}\n")
    css_bundle = "\n".join(css_chunks)

    js_chunks: list[str] = []
    for name in JS_MODULES:
        p = SRC_DIR / name
        js_chunks.append(f"// === {name} ===\n{read_text(p).rstrip()}\n")
    js_bundle = "\n".join(js_chunks)

    build_stamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    html = (
        template
        .replace("/*__METROPOLIS_CSS__*/", css_bundle)
        .replace("/*__METROPOLIS_JS__*/", js_bundle)
        .replace("__BUILD_TIMESTAMP__", build_stamp)
    )

    DIST_DIR.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(html, encoding="utf-8")

    digest = hashlib.sha256(html.encode("utf-8")).hexdigest()[:12]
    print(f"[build_v4] Wrote {OUT_FILE.relative_to(ROOT)} ({len(html):,} bytes, sha256:{digest})")
    print(f"[build_v4] Modules: CSS={CSS_MODULES}, JS={JS_MODULES}")
    return 0


if __name__ == "__main__":
    sys.exit(build())

#!/usr/bin/env python3
"""
Gate 5: Visual Regression Diff Test (tools/test_visual_diff.py)

Captures GC-01, GC-05, GC-07, and GC-08 in default Nitrate B&W.
  --update-baselines : saves golden reference PNGs into tools/baselines/
  (default)          : compares captures against tools/baselines/ using Pillow+NumPy;
                       fails if mean pixel diff exceeds 3.0% and writes diff PNGs
                       to screenshots/v4-qa/diffs/.
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import pathlib
import sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"
BASELINES_DIR = ROOT / "tools" / "baselines"
DIFFS_DIR = ROOT / "docs" / "screenshots" / "v4-qa" / "diffs"
MAX_MEAN_DIFF_PCT = 3.0

SHOTS = [
    {"id": "GC-01", "camIdx": 0, "time": "High Noon", "weather": "Clear"},
    {"id": "GC-05", "camIdx": 4, "time": "High Noon", "weather": "Clear"},
    {"id": "GC-07", "camIdx": 6, "time": "High Noon", "weather": "Clear"},
    {"id": "GC-08", "camIdx": 7, "time": "High Noon", "weather": "Clear"},
]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--update-baselines", action="store_true", help="Save new golden baselines into tools/baselines/")
    args = parser.parse_args()

    if not INDEX_HTML.is_file():
        print(f"ERROR: Missing {INDEX_HTML}")
        return 1

    BASELINES_DIR.mkdir(parents=True, exist_ok=True)
    DIFFS_DIR.mkdir(parents=True, exist_ok=True)

    page_errors: list[str] = []
    console_errors: list[str] = []
    captures: dict[str, bytes] = {}

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                "--ignore-gpu-blocklist",
            ],
        )
        page = browser.new_page(viewport={"width": 640, "height": 480})
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        page.goto(INDEX_HTML.resolve().as_uri(), wait_until="load")
        page.wait_for_function("() => globalThis.worldAPI && globalThis.METROPOLIS_GREYBOX", timeout=20000)

        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(false)")

        for s in SHOTS:
            data_url = page.evaluate(
                """(shot) => {
                    globalThis.worldAPI.setVisualMode('Nitrate B&W');
                    globalThis.worldAPI.setTimeOfDay(shot.time);
                    globalThis.worldAPI.setWeather(shot.weather);
                    globalThis.worldAPI.snapCamera(shot.camIdx);
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                    const gl = document.getElementById('greybox-canvas')?.getContext('webgl2');
                    if (gl) gl.finish();
                    return globalThis.worldAPI.capturePhoto({ caption: false, download: false }).dataUrl;
                }""",
                s,
            )
            captures[s["id"]] = base64.b64decode(data_url.split(",", 1)[1])

        browser.close()

    results = []
    all_pass = True

    for s in SHOTS:
        sid = s["id"]
        base_path = BASELINES_DIR / f"{sid}.png"
        raw = captures[sid]
        if args.update_baselines:
            base_path.write_bytes(raw)
            results.append({"id": sid, "action": "updated", "path": str(base_path.relative_to(ROOT)), "bytes": len(raw)})
            continue

        if not base_path.is_file():
            all_pass = False
            results.append({"id": sid, "ok": False, "error": f"Missing baseline {base_path.relative_to(ROOT)}"})
            continue

        img_cur = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), dtype=np.float32)
        img_ref = np.asarray(Image.open(base_path).convert("RGB"), dtype=np.float32)
        if img_cur.shape != img_ref.shape:
            all_pass = False
            results.append({"id": sid, "ok": False, "error": f"Shape mismatch {img_cur.shape} vs {img_ref.shape}"})
            continue

        diff = np.abs(img_cur - img_ref)
        mean_diff_pct = float(diff.mean() / 255.0 * 100.0)
        passed = mean_diff_pct <= MAX_MEAN_DIFF_PCT
        if not passed:
            all_pass = False
        diff_path = DIFFS_DIR / f"{sid}-diff.png"
        if mean_diff_pct > 0.05 or not passed:
            vis = np.clip(diff * 4.0, 0, 255).astype(np.uint8)
            Image.fromarray(vis).save(diff_path)
        results.append(
            {
                "id": sid,
                "ok": passed,
                "meanDiffPct": round(mean_diff_pct, 3),
                "limitPct": MAX_MEAN_DIFF_PCT,
            }
        )

    ok = all_pass and len(page_errors) == 0 and len(console_errors) == 0
    print(
        json.dumps(
            {
                "gate": "visual_diff",
                "mode": "update-baselines" if args.update_baselines else "compare",
                "ok": ok,
                "results": results,
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
            },
            indent=2,
        )
    )
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

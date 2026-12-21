#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Gate 5 Automated Verification

1. Confirms 0 page/console errors and reports frame time & draw-call overhead.
2. Captures 1.33:1 (960x720) Look-Dev screenshots into screenshots/v4-lookdev/:
   - GC-01-tinted.png, GC-01-nitrate.png, GC-01-ink.png, GC-01-stratigraphy.png
   - GC-01-night.png (Metropolis Night + sweeping searchlights)
   - GC-02-tinted.png (Grand Boulevard street level)
   - GC-07-tinted.png (Heart Machine subterranean lighting)
3. Confirms Gate 2, 3 & 4 regression checks (M toggle, S1 -> S5 lift traversal,
   GC-01 crown framing, S4-over-S3 clearances) still pass.
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
SHOT_DIR = ROOT / "screenshots" / "v4-lookdev"


def main() -> int:
    if not DIST_HTML.is_file():
        print(f"ERROR: Missing {DIST_HTML}. Run python3 tools/build_v4.py first.")
        return 1

    SHOT_DIR.mkdir(parents=True, exist_ok=True)
    uri = DIST_HTML.resolve().as_uri()
    page_errors: list[str] = []
    console_errors: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
            ]
        )
        page = browser.new_page(viewport={"width": 960, "height": 720})
        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text)
            if msg.type == "error"
            else None,
        )

        page.goto(uri, wait_until="load")
        page.wait_for_timeout(450)

        shots_plan = [
            ("GC-01-tinted.png",       0, "Tinted 1927",  "High Noon",        "Clear"),
            ("GC-01-nitrate.png",      0, "Nitrate B&W",  "High Noon",        "Clear"),
            ("GC-01-ink.png",          0, "Kettelhut Ink","High Noon",        "Clear"),
            ("GC-01-stratigraphy.png", 0, "Stratigraphy", "High Noon",        "Clear"),
            ("GC-01-night.png",        0, "Tinted 1927",  "Metropolis Night", "Clear"),
            ("GC-02-tinted.png",       1, "Tinted 1927",  "High Noon",        "Clear"),
            ("GC-07-tinted.png",       6, "Tinted 1927",  "High Noon",        "Clear"),
        ]

        captured: list[str] = []
        frame_times_ms: list[float] = []
        for fname, cam_idx, vmode, tod, wx in shots_plan:
            dt_ms = page.evaluate(
                """([ci, vm, td, w]) => {
                    globalThis.worldAPI.setVisualMode(vm);
                    globalThis.worldAPI.setTimeOfDay(td);
                    globalThis.worldAPI.setWeather(w);
                    const t0 = performance.now();
                    globalThis.METROPOLIS_GREYBOX.snapCamera(ci);
                    return Number((performance.now() - t0).toFixed(2));
                }""",
                [cam_idx, vmode, tod, wx],
            )
            frame_times_ms.append(dt_ms)
            page.wait_for_timeout(160)
            out_path = SHOT_DIR / fname
            page.screenshot(path=str(out_path))
            captured.append(str(out_path.relative_to(ROOT)))

        # Measure draw-call stats on GC-01 Night (maximum active searchlights)
        ld_night = page.evaluate(
            """() => {
                globalThis.worldAPI.setVisualMode("Tinted 1927");
                globalThis.worldAPI.setTimeOfDay("Metropolis Night");
                globalThis.worldAPI.setWeather("Rain");
                globalThis.METROPOLIS_GREYBOX.snapCamera(0);
                return {
                    arch: globalThis.METROPOLIS_GREYBOX.getArchStats(),
                    lookdev: globalThis.worldAPI.getLookDevState(),
                };
            }"""
        )

        # Gate 2/3/4 regression checks
        page.keyboard.press("KeyM")
        page.wait_for_timeout(150)
        atlas_visible = page.evaluate(
            "() => !document.getElementById('atlas-view').hidden && document.getElementById('greybox-view').hidden"
        )
        page.keyboard.press("KeyM")
        page.wait_for_timeout(150)
        view_restored = page.evaluate(
            "() => !document.getElementById('greybox-view').hidden && document.getElementById('atlas-view').hidden"
        )

        lift_chain = [
            ("workers_shift_lift_w", -97.5, "S1"),
            ("workers_shift_lift_w", -44.0, "S2"),
            ("babel_core_express", -48.0, "S2"),
            ("babel_core_express", 48.0, "S3"),
            ("babel_core_express", 160.0, "S4"),
            ("babel_core_express", 340.0, "S5"),
            ("babel_crown_lift", 563.2, "S5"),
        ]
        lift_ok = True
        for lift_id, target_y, expected_stratum in lift_chain:
            res = page.evaluate(
                """([lid, ty]) => {
                    const ok = globalThis.METROPOLIS_GREYBOX.rideLiftImmediate(lid, ty);
                    const st = globalThis.METROPOLIS_GREYBOX.getState();
                    return { ok, y: st.y, stratum: st.stratum };
                }""",
                [lift_id, target_y],
            )
            if not (res["ok"] and abs(res["y"] - target_y) < 0.01 and res["stratum"] == expected_stratum):
                lift_ok = False

        clearances = page.evaluate("() => globalThis.METROPOLIS_GREYBOX.checkS4OverS3Clearances()")
        gc01_sightline = page.evaluate("() => globalThis.METROPOLIS_GREYBOX.analyzeGC01Sightline()")

        browser.close()

    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and ld_night["arch"]["drawCalls"] == 5
        and atlas_visible
        and view_restored
        and lift_ok
        and clearances["ok"]
        and not gc01_sightline["crownClippedTop"]
    )

    report = {
        "ok": ok,
        "distBytes": DIST_HTML.stat().st_size,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "baseDrawCalls": ld_night["arch"]["drawCalls"],
        "lookdevExtraDrawCallsMax": ld_night["lookdev"]["extraDrawCalls"],
        "searchlightCount": ld_night["lookdev"]["searchlightCount"],
        "avgSnapFrameTimeMs": round(sum(frame_times_ms) / len(frame_times_ms), 2),
        "capturedScreenshots": captured,
        "regressions": {
            "atlasToggleOk": atlas_visible and view_restored,
            "liftTraversalS1ToS5Ok": lift_ok,
            "s4OverS3ClearancesOk": clearances["ok"],
            "gc01CrownFramed": not gc01_sightline["crownClippedTop"],
        },
    }

    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Gate 4 Automated Verification

1. Confirms WebGL 2 instanced 3D architecture renders with 0 console/page errors.
2. Reports total instance count, draw-call count, startup build time, and file size.
3. Captures 1.33:1 (960x720) architectural screenshots of GC-01 through GC-08 into
   screenshots/v4-arch/ and verifies GC-01 frames the full +632 m Babel crown tip.
4. Re-runs M-key 2D Atlas toggle, S1 -> S5 lift traversal, and S4-over-S3 clearance checks.
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
SHOT_DIR = ROOT / "screenshots" / "v4-arch"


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

        arch_stats = page.evaluate(
            "() => globalThis.METROPOLIS_GREYBOX.getArchStats()"
        )
        contract_ok = page.evaluate(
            "() => globalThis.METROPOLIS_CONTRACT.validate().ok"
        )
        cam_count = page.evaluate(
            "() => globalThis.METROPOLIS_CONTRACT.goldenCameras.length"
        )

        # Capture 1.33:1 architectural screenshots of GC-01 through GC-08
        captured: list[str] = []
        for idx in range(cam_count):
            cam_id = page.evaluate(
                f"""() => {{
                    globalThis.METROPOLIS_GREYBOX.snapCamera({idx});
                    return globalThis.METROPOLIS_CONTRACT.goldenCameras[{idx}].id;
                }}"""
            )
            page.wait_for_timeout(160)
            out_path = SHOT_DIR / f"{cam_id}.png"
            page.screenshot(path=str(out_path))
            captured.append(str(out_path.relative_to(ROOT)))

        # Verify M-key toggle to Step 2 2D Master Plan & back
        page.keyboard.press("KeyM")
        page.wait_for_timeout(180)
        atlas_visible = page.evaluate(
            "() => !document.getElementById('atlas-view').hidden && document.getElementById('greybox-view').hidden"
        )
        page.keyboard.press("KeyM")
        page.wait_for_timeout(150)
        arch_restored = page.evaluate(
            "() => !document.getElementById('greybox-view').hidden && document.getElementById('atlas-view').hidden"
        )

        # Re-run S1 -> S5 continuous lift traversal regression test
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

        # Re-run S4-over-S3 clearances & GC-01 crown framing check
        clearances = page.evaluate(
            "() => globalThis.METROPOLIS_GREYBOX.checkS4OverS3Clearances()"
        )
        gc01_sightline = page.evaluate(
            "() => globalThis.METROPOLIS_GREYBOX.analyzeGC01Sightline()"
        )

        browser.close()

    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and contract_ok
        and arch_stats is not None
        and arch_stats["totalInstances"] > 1000
        and arch_stats["drawCalls"] <= 6
        and atlas_visible
        and arch_restored
        and lift_ok
        and clearances["ok"]
        and not gc01_sightline["crownClippedTop"]
    )

    report = {
        "ok": ok,
        "distBytes": DIST_HTML.stat().st_size,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "archStats": arch_stats,
        "capturedScreenshots": captured,
        "atlasToggleOk": atlas_visible and arch_restored,
        "liftTraversalS1ToS5Ok": lift_ok,
        "s4OverS3Clearances": {
            "ok": clearances["ok"],
            "crossingCount": clearances["crossingCount"],
            "minClearanceM": clearances["minClearanceM"],
            "requiredM": clearances["requiredM"],
        },
        "gc01Sightline": {
            "vFovDeg": 72,
            "crownClippedTop": gc01_sightline["crownClippedTop"],
            "crownTopV": round(gc01_sightline["projections"]["crownTop"]["v"], 4),
            "lanternV": round(gc01_sightline["projections"]["lantern"]["v"], 4),
            "starSouthTipV": round(gc01_sightline["projections"]["starSouthTip"]["v"], 4),
            "lowerDrumMidV": round(gc01_sightline["projections"]["lowerDrumMid"]["v"], 4),
        },
    }

    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

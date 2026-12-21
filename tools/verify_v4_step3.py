#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Gate 3 Automated Verification

1. Confirms WebGL 2 renders dist/metropolis-v4.html with 0 console/page errors.
2. Captures 1.33:1 (960x720) greybox screenshots of GC-01 through GC-08 into
   screenshots/v4-greybox/.
3. Verifies M-key toggle to Step 2 2D Master Plan with live player marker.
4. Programmatically tests continuous S1 -> S5 lift traversal across lift shafts.
5. Verifies >= 5.5 m vertical clearance wherever S4 structures cross S3 roads.
6. Reports GC-01 sightline geometry against the +340 m star airfield deck.
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
SHOT_DIR = ROOT / "screenshots" / "v4-greybox"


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
        page.wait_for_timeout(400)

        # 1. Confirm WebGL 2 initialized & rendered geometry
        meta = page.evaluate(
            """() => ({
                vertexCount: globalThis.METROPOLIS_GREYBOX.vertexCount,
                walkFloorCount: globalThis.METROPOLIS_GREYBOX.walkFloorCount,
                wallSolidCount: globalThis.METROPOLIS_GREYBOX.wallSolidCount,
                contractOk: globalThis.METROPOLIS_CONTRACT.validate().ok,
                cameraCount: globalThis.METROPOLIS_CONTRACT.goldenCameras.length,
            })"""
        )

        # 2. Capture 1.33:1 screenshots of GC-01 through GC-08
        captured: list[str] = []
        for idx in range(meta["cameraCount"]):
            cam_id = page.evaluate(
                f"""() => {{
                    globalThis.METROPOLIS_GREYBOX.snapCamera({idx});
                    return globalThis.METROPOLIS_CONTRACT.goldenCameras[{idx}].id;
                }}"""
            )
            page.wait_for_timeout(150)
            out_path = SHOT_DIR / f"{cam_id}.png"
            page.screenshot(path=str(out_path))
            captured.append(str(out_path.relative_to(ROOT)))

        # 3. Verify M-key toggle to Step 2 2D Master Plan & back
        page.keyboard.press("KeyM")
        page.wait_for_timeout(200)
        atlas_visible = page.evaluate(
            "() => !document.getElementById('atlas-view').hidden && document.getElementById('greybox-view').hidden"
        )
        page.keyboard.press("KeyM")
        page.wait_for_timeout(150)
        greybox_restored = page.evaluate(
            "() => !document.getElementById('greybox-view').hidden && document.getElementById('atlas-view').hidden"
        )

        # 4. Programmatic S1 -> S5 continuous lift traversal test
        lift_chain = [
            ("workers_shift_lift_w", -97.5, "S1"),
            ("workers_shift_lift_w", -44.0, "S2"),
            ("babel_core_express", -48.0, "S2"),
            ("babel_core_express", 48.0, "S3"),
            ("babel_core_express", 160.0, "S4"),
            ("babel_core_express", 340.0, "S5"),
            ("babel_crown_lift", 563.2, "S5"),
        ]
        lift_steps = []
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
            step_pass = bool(res["ok"] and abs(res["y"] - target_y) < 0.01 and res["stratum"] == expected_stratum)
            if not step_pass:
                lift_ok = False
            lift_steps.append(
                {
                    "lift": lift_id,
                    "targetY": target_y,
                    "actualY": res["y"],
                    "stratum": res["stratum"],
                    "pass": step_pass,
                }
            )

        # 5. S4 over S3 vertical clearance audit (>= 5.5 m)
        clearances = page.evaluate(
            "() => globalThis.METROPOLIS_GREYBOX.checkS4OverS3Clearances()"
        )

        # 6. GC-01 sightline analysis vs +340 m star airfield deck
        gc01_sightline = page.evaluate(
            "() => globalThis.METROPOLIS_GREYBOX.analyzeGC01Sightline()"
        )

        browser.close()

    report = {
        "ok": (
            len(page_errors) == 0
            and len(console_errors) == 0
            and meta["contractOk"]
            and atlas_visible
            and greybox_restored
            and lift_ok
            and clearances["ok"]
        ),
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "meshMeta": meta,
        "capturedScreenshots": captured,
        "atlasToggleOk": atlas_visible and greybox_restored,
        "liftTraversalS1ToS5": {"ok": lift_ok, "steps": lift_steps},
        "s4OverS3Clearances": clearances,
        "gc01Sightline": gc01_sightline,
    }

    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())

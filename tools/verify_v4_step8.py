#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Step 8 Final Showcase & Regression Verification

Verifies:
1. 0 page/console errors, 0 Ring 2 vs. Ring 1 overlaps, and 0 2D Atlas label
   bounding-box intersections (overview & zoomed modes) + zero footer overlap.
2. All Gate 2–7 + Expansion regression checks:
   - World Contract validation (34 parcels, 20 portals, 7 closed loops, road/rail grades)
   - GC-01 hold-W for 2s balcony railing check (y > 315 m)
   - GC-01 balcony lift to S3 Street Level (0 m)
   - Swept vertical fall check (zero floor tunneling)
   - Full S1 -> S5 lift traversal chain
   - Car enter, drive (> 5 m), and exit
   - UI Photo Mode PNG generation
   - GC-01 +632 m Babel crown tip framing
3. Reports final v4.0 metrics: instance count, draw calls, build time, avg frame time,
   and single-file byte size.
4. Captures 9 1.33:1 (960x720) showcase screenshots into screenshots/v4-final/:
   - GC-01-day-final.png
   - GC-01-night-final.png
   - GC-01-ink-final.png
   - GC-03-babel-day-final.png
   - GC-03-babel-night-final.png
   - GC-05-stadium-final.png
   - GC-07-heart-final.png
   - ui-atlas-overview-final.png
   - ui-atlas-zoomed-final.png
"""

from __future__ import annotations

import base64
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "index.html"
SHOT_DIR = ROOT / "docs" / "screenshots" / "v4-final"


def count_box_intersections(boxes: list[dict]) -> int:
    overlaps = 0
    n = len(boxes)
    for i in range(n):
        a = boxes[i]
        for j in range(i + 1, n):
            b = boxes[j]
            separated = (
                a["x1"] <= b["x0"]
                or a["x0"] >= b["x1"]
                or a["y1"] <= b["y0"]
                or a["y0"] >= b["y1"]
            )
            if not separated:
                overlaps += 1
    return overlaps


def capture_viewport_png(cdp, page, out_path: pathlib.Path, flush_webgl: bool = True) -> None:
    if flush_webgl:
        page.evaluate(
            """() => new Promise((resolve) => {
                globalThis.METROPOLIS_UI?.refreshHud?.();
                const gl = document.getElementById('greybox-canvas')?.getContext('webgl2');
                if (gl) gl.finish();
                requestAnimationFrame(() => requestAnimationFrame(resolve));
            })"""
        )
    else:
        page.evaluate(
            """() => new Promise((resolve) => {
                globalThis.METROPOLIS_UI?.refreshHud?.();
                requestAnimationFrame(() => requestAnimationFrame(resolve));
            })"""
        )
    shot = cdp.send("Page.captureScreenshot", {"format": "png"})
    out_path.write_bytes(base64.b64decode(shot["data"]))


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
        cdp = page.context.new_cdp_session(page)
        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text)
            if msg.type == "error"
            else None,
        )

        page.goto(uri, wait_until="load")
        page.wait_for_timeout(300)

        # Pause continuous background WebGL rAF while capturing deterministic frames
        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(false)")

        # ------------------------------------------------------------------
        # 1. Core Contract, Fabric Clearances & Performance Metrics
        # ------------------------------------------------------------------
        metrics = page.evaluate(
            """() => {
                const contractReport = globalThis.METROPOLIS_CONTRACT.validate();
                const fabAudit = globalThis.METROPOLIS_FABRIC.validateClearances();
                const arch = globalThis.METROPOLIS_GREYBOX.getArchStats();
                const sim = globalThis.METROPOLIS_GREYBOX.getSimStats();
                const tel = globalThis.worldAPI.getTelemetry();
                const t0 = performance.now();
                for (let i = 0; i < 60; i++) globalThis.METROPOLIS_SIM.update(1 / 60);
                const simAvgMs = (performance.now() - t0) / 60;
                const tr0 = performance.now();
                globalThis.METROPOLIS_GREYBOX.stepSim(1 / 60);
                const submitMs = performance.now() - tr0;
                return {
                    contractOk: contractReport.ok,
                    fabAudit,
                    arch,
                    sim,
                    tel,
                    avgFrameSubmitMs: Number((simAvgMs + submitMs).toFixed(2)),
                };
            }"""
        )

        # ------------------------------------------------------------------
        # 2. Showcase 3D Captures (1.33:1 · 960x720)
        # ------------------------------------------------------------------
        # (a) GC-01-day-final.png (Tinted 1927 · High Noon)
        page.evaluate(
            """() => {
                globalThis.worldAPI.setVisualMode('Tinted 1927');
                globalThis.worldAPI.setTimeOfDay('High Noon');
                globalThis.worldAPI.setWeather('Clear');
                globalThis.worldAPI.snapCamera(0);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "GC-01-day-final.png")

        # (b) GC-01-night-final.png (Tinted 1927 · Metropolis Night)
        page.evaluate(
            """() => {
                globalThis.worldAPI.setVisualMode('Tinted 1927');
                globalThis.worldAPI.setTimeOfDay('Metropolis Night');
                globalThis.worldAPI.setWeather('Clear');
                globalThis.worldAPI.snapCamera(0);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "GC-01-night-final.png")

        # (c) GC-01-ink-final.png (Kettelhut Ink · High Noon)
        page.evaluate(
            """() => {
                globalThis.worldAPI.setVisualMode('Kettelhut Ink');
                globalThis.worldAPI.setTimeOfDay('High Noon');
                globalThis.worldAPI.setWeather('Clear');
                globalThis.worldAPI.snapCamera(0);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "GC-01-ink-final.png")

        # (d) GC-03-babel-day-final.png (Babel Star Deck overlooking wall-to-wall radial city)
        page.evaluate(
            """() => {
                const babel = globalThis.METROPOLIS_CONTRACT.parcels.find(p => p.id === 'babel_tower');
                globalThis.worldAPI.setVisualMode('Tinted 1927');
                globalThis.worldAPI.setTimeOfDay('High Noon');
                globalThis.worldAPI.setWeather('Clear');
                globalThis.METROPOLIS_GREYBOX.teleport(babel.x + 88, babel.starDeckY, babel.z + 65, 2.35, -0.18);
                globalThis.worldAPI.setMatte(true);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "GC-03-babel-day-final.png")

        # (e) GC-03-babel-night-final.png (Babel Star Deck overlooking night skyline)
        page.evaluate(
            """() => {
                globalThis.worldAPI.setTimeOfDay('Metropolis Night');
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "GC-03-babel-night-final.png")

        # (f) GC-05-stadium-final.png (Club of the Sons Schüfftan vista with socketed gantry)
        page.evaluate(
            """() => {
                globalThis.worldAPI.setVisualMode('Tinted 1927');
                globalThis.worldAPI.setTimeOfDay('High Noon');
                globalThis.worldAPI.setWeather('Clear');
                globalThis.worldAPI.snapCamera(4);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "GC-05-stadium-final.png")

        # (g) GC-07-heart-final.png (Heart Machine subterranean glow)
        page.evaluate(
            """() => {
                globalThis.worldAPI.setVisualMode('Tinted 1927');
                globalThis.worldAPI.setTimeOfDay('High Noon');
                globalThis.worldAPI.setWeather('Clear');
                globalThis.worldAPI.snapCamera(6);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "GC-07-heart-final.png")

        # ------------------------------------------------------------------
        # 3. 2D Spatial Atlas Overhaul Verification & Captures
        # ------------------------------------------------------------------
        page.evaluate("() => globalThis.worldAPI.snapCamera(0)")
        page.keyboard.press("KeyM")
        page.wait_for_timeout(120)

        atlas_overview = page.evaluate(
            """() => {
                globalThis.METROPOLIS_ATLAS.fitPlan();
                const view = globalThis.METROPOLIS_ATLAS.getView();
                const labels = globalThis.METROPOLIS_ATLAS.getPlacedLabels();
                const cRect = document.getElementById('atlas-canvas').getBoundingClientRect();
                const sRect = document.getElementById('atlas-statusbar').getBoundingClientRect();
                return {
                    pxPerM: view.pxPerM,
                    labels,
                    footerSeparated: sRect.top >= cRect.bottom - 1.5,
                };
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "ui-atlas-overview-final.png", flush_webgl=False)

        atlas_zoomed = page.evaluate(
            """() => {
                globalThis.METROPOLIS_ATLAS.setView(0, 30, 1.55);
                const view = globalThis.METROPOLIS_ATLAS.getView();
                const labels = globalThis.METROPOLIS_ATLAS.getPlacedLabels();
                return {
                    pxPerM: view.pxPerM,
                    labels,
                };
            }"""
        )
        capture_viewport_png(cdp, page, SHOT_DIR / "ui-atlas-zoomed-final.png", flush_webgl=False)

        # Return to 3D
        page.keyboard.press("KeyM")
        page.wait_for_timeout(120)

        overview_intersections = count_box_intersections(atlas_overview["labels"])
        zoomed_intersections = count_box_intersections(atlas_zoomed["labels"])
        overview_no_secondary = all(lbl["priority"] <= 3 for lbl in atlas_overview["labels"])

        # ------------------------------------------------------------------
        # 4. Gate 2–7 & Expansion Regression Suite
        # ------------------------------------------------------------------
        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(true)")

        # (a) GC-01 hold W for 2s balcony railing check
        page.evaluate("() => globalThis.worldAPI.snapCamera(0)")
        page.keyboard.down("KeyW")
        page.wait_for_timeout(2000)
        page.keyboard.up("KeyW")
        gc01_walk_state = page.evaluate("() => globalThis.worldAPI.getPlayerPose()")
        gc01_railing_ok = gc01_walk_state["y"] > 315.0

        # (b) GC-01 balcony lift to S3 Street Level (0 m)
        balcony_lift_ok = page.evaluate(
            """() => {
                const ok = globalThis.METROPOLIS_GREYBOX.rideLiftImmediate('gc01_balcony_lift', 0);
                const st = globalThis.METROPOLIS_GREYBOX.getState();
                return ok && Math.abs(st.y - 0) < 0.01 && st.stratum === 'S3';
            }"""
        )

        # (c) Swept vertical fall check
        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.teleport(-12, 140, 148)")
        page.wait_for_timeout(1100)
        swept_fall_state = page.evaluate("() => globalThis.worldAPI.getPlayerPose()")
        swept_fall_ok = swept_fall_state["y"] >= -0.05

        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(false)")

        # (d) S1 -> S5 lift traversal chain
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

        # (e) Car enter, drive (> 5 m), and exit
        car_ok = page.evaluate(
            """() => {
                const car = globalThis.METROPOLIS_SIM.getCars()[0];
                globalThis.METROPOLIS_GREYBOX.teleport(car.x - 1.5, car.y, car.z);
                const enterRes = globalThis.METROPOLIS_GREYBOX.interactE(false);
                const start = [car.x, car.z];
                for (let i = 0; i < 45; i++) {
                    globalThis.METROPOLIS_SIM.stepPlayerCar(car, 1/30, 1, 0, false, (x,z)=>[x,z], ()=>0);
                }
                const driven = Math.hypot(car.x - start[0], car.z - start[1]);
                const exitRes = globalThis.METROPOLIS_GREYBOX.interactE(false);
                return enterRes.action === 'enter_car' && driven > 5.0 && exitRes.action === 'exit_car';
            }"""
        )

        # (f) Photo Mode PNG export check
        photo_ok = page.evaluate(
            """() => {
                globalThis.worldAPI.snapCamera(0);
                const res = globalThis.worldAPI.capturePhoto({ caption: true, download: false });
                return typeof res.dataUrl === 'string' && res.dataUrl.startsWith('data:image/png;base64,') && res.dataUrl.length > 5000;
            }"""
        )

        # (g) GC-01 +632 m Babel crown tip framing
        gc01_framed = page.evaluate("() => !globalThis.METROPOLIS_GREYBOX.analyzeGC01Sightline().crownClippedTop")

        browser.close()

    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and metrics["contractOk"]
        and metrics["fabAudit"]["ok"]
        and metrics["arch"]["drawCalls"] == 5
        and overview_intersections == 0
        and zoomed_intersections == 0
        and len(atlas_overview["labels"]) >= 4
        and len(atlas_zoomed["labels"]) > len(atlas_overview["labels"])
        and overview_no_secondary
        and atlas_overview["footerSeparated"]
        and gc01_railing_ok
        and balcony_lift_ok
        and swept_fall_ok
        and lift_ok
        and car_ok
        and photo_ok
        and gc01_framed
    )

    report = {
        "ok": ok,
        "distBytes": DIST_HTML.stat().st_size,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "metrics": {
            "staticInstances": metrics["arch"]["totalInstances"],
            "dynamicInstances": metrics["sim"]["dynamicInstances"],
            "totalInstances": metrics["arch"]["totalInstances"] + metrics["sim"]["dynamicInstances"],
            "baseDrawCalls": metrics["arch"]["drawCalls"],
            "totalDrawCalls": metrics["tel"]["totalDrawCalls"],
            "buildTimeMs": metrics["arch"]["buildTimeMs"],
            "avgFrameSubmitMs": metrics["avgFrameSubmitMs"],
            "ring2Blocks": metrics["fabAudit"]["ring2BlockCount"],
            "ring3Blocks": metrics["fabAudit"]["ring3BlockCount"],
            "ring2Overlaps": metrics["fabAudit"]["parcelOverlaps"],
            "ring2CorridorViolations": metrics["fabAudit"]["corridorViolations"],
        },
        "atlasChecks": {
            "overviewZoomPxPerM": round(atlas_overview["pxPerM"], 3),
            "overviewLabelCount": len(atlas_overview["labels"]),
            "overviewIntersections": overview_intersections,
            "overviewPrimaryOnly": overview_no_secondary,
            "zoomedZoomPxPerM": round(atlas_zoomed["pxPerM"], 3),
            "zoomedLabelCount": len(atlas_zoomed["labels"]),
            "zoomedIntersections": zoomed_intersections,
            "footerStatusBarSeparated": atlas_overview["footerSeparated"],
        },
        "regressions": {
            "contractOk": metrics["contractOk"],
            "gc01HoldW2sY": round(gc01_walk_state["y"], 2),
            "gc01RailingOk": gc01_railing_ok,
            "gc01BalconyLiftToS3Ok": balcony_lift_ok,
            "sweptFallNoTunnelOk": swept_fall_ok,
            "liftTraversalS1ToS5Ok": lift_ok,
            "carDriveExitOk": car_ok,
            "photoModePngOk": photo_ok,
            "gc01CrownFramed": gc01_framed,
        },
        "capturedScreenshots": [
            "docs/screenshots/v4-final/GC-01-day-final.png",
            "docs/screenshots/v4-final/GC-01-night-final.png",
            "docs/screenshots/v4-final/GC-01-ink-final.png",
            "docs/screenshots/v4-final/GC-03-babel-day-final.png",
            "docs/screenshots/v4-final/GC-03-babel-night-final.png",
            "docs/screenshots/v4-final/GC-05-stadium-final.png",
            "docs/screenshots/v4-final/GC-07-heart-final.png",
            "docs/screenshots/v4-final/ui-atlas-overview-final.png",
            "docs/screenshots/v4-final/ui-atlas-zoomed-final.png",
        ],
    }

    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 City Scale Expansion Verification (Ring 2 & Ring 3)

1. Confirms 0 page/console errors and 0 overlaps between Ring 2 blocks and any
   Ring 1 parcel or transit corridor (>= 4 m clearance).
2. Reports total instance count, GPU draw calls, geometry build time, and frame time.
3. Captures 1.33:1 (960x720) screenshots into screenshots/v4-city-expansion/:
   - GC-01-expansion.png (Grand Canyon)
   - GC-03-babel-vista.png (Babel +340 m Star Deck looking out over radial Ring 2 & 3)
   - GC-03-babel-night.png (Babel +340 m Star Deck at Metropolis Night)
   - GC-05-stadium-expansion.png (Club of the Sons Stadium vista)
4. Re-runs Gate 2–7 regressions (S1 -> S5 lifts, car drive/exit, GC-01 framing).
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "index.html"
SHOT_DIR = ROOT / "docs" / "screenshots" / "v4-city-expansion"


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
        page.wait_for_timeout(500)

        # 1. Clearance audit & instance/draw-call metrics
        metrics = page.evaluate(
            """() => {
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
                    fabAudit,
                    arch,
                    sim,
                    tel,
                    avgFrameSubmitMs: Number((simAvgMs + submitMs).toFixed(2)),
                };
            }"""
        )

        # 2. Capture GC-01, GC-03 (outward star deck panorama day & night), and GC-05
        # GC-01 Grand Canyon
        page.evaluate(
            """() => {
                globalThis.worldAPI.setVisualMode('Tinted 1927');
                globalThis.worldAPI.setTimeOfDay('High Noon');
                globalThis.worldAPI.setWeather('Clear');
                globalThis.worldAPI.snapCamera(0);
            }"""
        )
        page.wait_for_timeout(200)
        page.screenshot(path=str(SHOT_DIR / "GC-01-expansion.png"), timeout=60000)

        # GC-03 Babel +340 m Star Deck looking outward south-southeast across the full radial city
        page.evaluate(
            """() => {
                const babel = globalThis.METROPOLIS_CONTRACT.parcels.find(p => p.id === 'babel_tower');
                globalThis.worldAPI.setTimeOfDay('High Noon');
                globalThis.METROPOLIS_GREYBOX.teleport(babel.x + 88, babel.starDeckY, babel.z + 65, 2.35, -0.18);
                globalThis.worldAPI.setMatte(true);
            }"""
        )
        page.wait_for_timeout(220)
        page.screenshot(path=str(SHOT_DIR / "GC-03-babel-vista.png"), timeout=60000)

        # GC-03 Babel +340 m Star Deck at Metropolis Night (endless sea of warm window light)
        page.evaluate(
            """() => {
                globalThis.worldAPI.setTimeOfDay('Metropolis Night');
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
            }"""
        )
        page.wait_for_timeout(220)
        page.screenshot(path=str(SHOT_DIR / "GC-03-babel-night.png"), timeout=60000)

        # GC-05 Club of the Sons Stadium vista
        page.evaluate(
            """() => {
                globalThis.worldAPI.setTimeOfDay('High Noon');
                globalThis.worldAPI.snapCamera(4);
            }"""
        )
        page.wait_for_timeout(200)
        page.screenshot(path=str(SHOT_DIR / "GC-05-stadium-expansion.png"), timeout=60000)

        # 3. Physics & Spawn Checks:
        #    (a) Spawn at GC-01, hold W for 2 seconds -> stopped cleanly by balcony railing (y > 315 m)
        page.evaluate("() => globalThis.worldAPI.snapCamera(0)")
        page.keyboard.down("KeyW")
        page.wait_for_timeout(2000)
        page.keyboard.up("KeyW")
        gc01_walk_state = page.evaluate("() => globalThis.worldAPI.getPlayerPose()")
        gc01_railing_ok = gc01_walk_state["y"] > 315.0

        #    (b) GC-01 balcony lift directly down to S3 Street Level (0 m)
        balcony_lift_ok = page.evaluate(
            """() => {
                const ok = globalThis.METROPOLIS_GREYBOX.rideLiftImmediate('gc01_balcony_lift', 0);
                const st = globalThis.METROPOLIS_GREYBOX.getState();
                return ok && Math.abs(st.y - 0) < 0.01 && st.stratum === 'S3';
            }"""
        )

        #    (c) Swept vertical fall check: drop from y=140 m above S3 street -> must land at y=0 (zero tunnel!)
        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.teleport(-12, 140, 148)")
        page.wait_for_timeout(1200)
        swept_fall_state = page.evaluate("() => globalThis.worldAPI.getPlayerPose()")
        # Even if still falling or landed, must NEVER be below 0 m (never tunnel through S3 into S2/S1)
        swept_fall_ok = swept_fall_state["y"] >= -0.05

        # 4. Regression checks (S1 -> S5 lifts, car drive/exit, GC-01 framing)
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

        gc01_framed = page.evaluate("() => !globalThis.METROPOLIS_GREYBOX.analyzeGC01Sightline().crownClippedTop")

        browser.close()

    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and metrics["fabAudit"]["ok"]
        and metrics["arch"]["drawCalls"] == 5
        and gc01_railing_ok
        and balcony_lift_ok
        and swept_fall_ok
        and lift_ok
        and car_ok
        and gc01_framed
    )

    report = {
        "ok": ok,
        "distBytes": DIST_HTML.stat().st_size,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "fabricClearanceAudit": metrics["fabAudit"],
        "staticInstances": metrics["arch"]["totalInstances"],
        "dynamicInstances": metrics["sim"]["dynamicInstances"],
        "baseDrawCalls": metrics["arch"]["drawCalls"],
        "totalDrawCalls": metrics["tel"]["totalDrawCalls"],
        "buildTimeMs": metrics["arch"]["buildTimeMs"],
        "avgFrameSubmitMs": metrics["avgFrameSubmitMs"],
        "physicsFixes": {
            "gc01HoldW2sY": round(gc01_walk_state["y"], 2),
            "gc01RailingOk": gc01_railing_ok,
            "gc01BalconyLiftToS3Ok": balcony_lift_ok,
            "sweptFallY": round(swept_fall_state["y"], 2),
            "sweptFallNoTunnelOk": swept_fall_ok,
        },
        "capturedScreenshots": [
            "docs/screenshots/v4-city-expansion/GC-01-expansion.png",
            "docs/screenshots/v4-city-expansion/GC-03-babel-vista.png",
            "docs/screenshots/v4-city-expansion/GC-03-babel-night.png",
            "docs/screenshots/v4-city-expansion/GC-05-stadium-expansion.png",
        ],
        "regressions": {
            "liftTraversalS1ToS5Ok": lift_ok,
            "carDriveExitOk": car_ok,
            "gc01CrownFramed": gc01_framed,
        },
    }

    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

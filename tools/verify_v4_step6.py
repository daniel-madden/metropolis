#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Gate 6 Automated Verification

1. Confirms 0 page/console errors and reports dynamic instance count, total draw calls,
   and average frame time over 120 simulated frames.
2. Verifies dynamic agents advance cleanly along splines with zero NaN transforms,
   and tests entering, driving, and exiting a 1920s motorcar cleanly.
3. Captures 1.33:1 (960x720) screenshots into screenshots/v4-sim/:
   - GC-01-night-warm.png
   - GC-02-traffic.png
   - GC-07-heart-active.png
4. Re-runs Gate 2–5 regression checks (M toggle, S1 -> S5 lifts, GC-01 framing, clearances).
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
SHOT_DIR = ROOT / "screenshots" / "v4-sim"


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

        # 1. Benchmark 120 simulated frames & verify spline progression + zero NaN
        sim_bench = page.evaluate(
            """() => {
                const tr0 = globalThis.METROPOLIS_SIM.getTrains()[0];
                const startPos = [tr0.x, tr0.y, tr0.z];
                const t0 = performance.now();
                for (let i = 0; i < 120; i++) {
                    globalThis.METROPOLIS_SIM.update(1 / 60);
                }
                const simMs = performance.now() - t0;
                const trStart = performance.now();
                globalThis.METROPOLIS_GREYBOX.stepSim(1 / 60);
                const renderSubmitMs = performance.now() - trStart;
                const endPos = [tr0.x, tr0.y, tr0.z];
                const trainMovedM = Math.hypot(
                    endPos[0] - startPos[0],
                    endPos[1] - startPos[1],
                    endPos[2] - startPos[2]
                );
                return {
                    avgFrameMs: Number((simMs / 120 + renderSubmitMs).toFixed(2)),
                    avgSimUpdateMs: Number((simMs / 120).toFixed(3)),
                    trainMovedM: Number(trainMovedM.toFixed(2)),
                    simStats: globalThis.METROPOLIS_GREYBOX.getSimStats(),
                    archStats: globalThis.METROPOLIS_GREYBOX.getArchStats(),
                    lookdev: globalThis.worldAPI.getLookDevState(),
                };
            }"""
        )

        # 2. Test entering, driving, and exiting a 1920s motorcar cleanly
        car_test = page.evaluate(
            """() => {
                const car = globalThis.METROPOLIS_SIM.getCars()[0];
                globalThis.METROPOLIS_GREYBOX.teleport(car.x - 1.5, car.y, car.z);
                const enterRes = globalThis.METROPOLIS_GREYBOX.interactE(false);
                const start = [car.x, car.z];
                for (let i = 0; i < 45; i++) {
                    globalThis.METROPOLIS_SIM.stepPlayerCar(
                        car, 1 / 30, 1, 0, false, (x, z) => [x, z], () => 0
                    );
                }
                const end = [car.x, car.z];
                const drivenM = Math.hypot(end[0] - start[0], end[1] - start[1]);
                const exitRes = globalThis.METROPOLIS_GREYBOX.interactE(false);
                const stAfter = globalThis.METROPOLIS_GREYBOX.getState();
                return {
                    enterAction: enterRes.action,
                    drivenM: Number(drivenM.toFixed(2)),
                    exitAction: exitRes.action,
                    drivingAfterExit: stAfter.drivingCarId !== null,
                    ok: enterRes.action === 'enter_car' && drivenM > 5.0 && exitRes.action === 'exit_car' && stAfter.drivingCarId === null,
                };
            }"""
        )

        # 3. Capture 1.33:1 Gate 6 screenshots
        shots_plan = [
            ("GC-01-night-warm.png",   0, "Tinted 1927", "Metropolis Night", "Clear"),
            ("GC-02-traffic.png",      1, "Tinted 1927", "High Noon",        "Clear"),
            ("GC-07-heart-active.png", 6, "Tinted 1927", "High Noon",        "Clear"),
        ]
        captured: list[str] = []
        for fname, cam_idx, vmode, tod, wx in shots_plan:
            page.evaluate(
                """([ci, vm, td, w]) => {
                    globalThis.worldAPI.setVisualMode(vm);
                    globalThis.worldAPI.setTimeOfDay(td);
                    globalThis.worldAPI.setWeather(w);
                    globalThis.METROPOLIS_GREYBOX.snapCamera(ci);
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                }""",
                [cam_idx, vmode, tod, wx],
            )
            page.wait_for_timeout(160)
            out_path = SHOT_DIR / fname
            page.screenshot(path=str(out_path))
            captured.append(str(out_path.relative_to(ROOT)))

        # 4. Gate 2–5 regression checks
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
        audio_mute_ok = page.evaluate(
            "() => globalThis.worldAPI.setAudioMuted(true) === true && globalThis.worldAPI.setAudioMuted(false) === false"
        )

        browser.close()

    total_dc = sim_bench["archStats"]["drawCalls"] + sim_bench["lookdev"]["extraDrawCalls"]
    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and not sim_bench["simStats"]["hasNaN"]
        and sim_bench["trainMovedM"] > 10.0
        and car_test["ok"]
        and atlas_visible
        and view_restored
        and lift_ok
        and clearances["ok"]
        and not gc01_sightline["crownClippedTop"]
        and audio_mute_ok
    )

    report = {
        "ok": ok,
        "distBytes": DIST_HTML.stat().st_size,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "dynamicInstances": sim_bench["simStats"]["dynamicInstances"],
        "staticInstances": sim_bench["archStats"]["totalInstances"],
        "totalDrawCalls": total_dc,
        "avgFrameTimeMsOver120": sim_bench["avgFrameMs"],
        "trainMovedM": sim_bench["trainMovedM"],
        "hasNaN": sim_bench["simStats"]["hasNaN"],
        "carDriveTest": car_test,
        "audioMuteToggleOk": audio_mute_ok,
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

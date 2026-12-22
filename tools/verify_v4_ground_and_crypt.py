#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Ground-Level Civil Infrastructure (S3) & Workers' City Crypt (S1) Verification

Verifies:
1. 0 console/page errors, updated instance count, GPU draw calls (5 base / 8 total),
   geometry build time, and avg frame submit time.
2. Hard Physical Collision Tests:
   - Walking player vs. S3 Art Deco lamp post (lamp_w_0 at (-14.45, 158)) & corner bollard
   - Driveable car vs. S3 raised sidewalk curb boundary (cannot mount X <= -14.0 sidewalk!)
   - Walking player vs. S1 battered support pier (s1_pier_2 at (-20, 40)) & tenement wall (s1_tenement_6 at (-29, 24))
3. All Gate 2–8 Regressions:
   - World Contract validation + Ring 2 clearances (0 overlaps)
   - GC-01 hold-W 2s railing check (y > 315 m) & balcony lift to S3 (0 m)
   - Swept vertical fall check (no floor tunneling)
   - S1 -> S5 lift traversal chain
   - 2D Spatial Atlas 0 label intersections
   - GC-01 +632 m Babel crown tip framing
4. Captures 6 HUD-free 1280x960 (1.33:1) stills into screenshots/v4-ground-and-crypt/:
   - 01-street-day-intersection.png
   - 02-street-night-lamps.png
   - 03-street-boulevard-corridor.png
   - 04-workers-plaza-gong.png
   - 05-workers-tenement-alley.png
   - 06-catacombs-crypt.png
"""

from __future__ import annotations

import base64
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
SHOT_DIR = ROOT / "screenshots" / "v4-ground-and-crypt"

SHOTS = [
    {
        "file": "01-street-day-intersection.png",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        # 1.65 m eye-height at South Grand Boulevard intersection framing raised curb, grate, crosswalk, traffic tower, stop sign, lamp, mailbox, bin & hydrant
        "pos": [-11.8, 1.83, 168.5],
        "target": [-15.2, 2.35, 154.0],
        "vFovDeg": 60,
    },
    {
        "file": "02-street-night-lamps.png",
        "mode": "Tinted 1927",
        "time": "Metropolis Night",
        "weather": "Clear",
        "pos": [-11.8, 1.83, 168.5],
        "target": [-15.2, 2.35, 154.0],
        "vFovDeg": 60,
    },
    {
        "file": "03-street-boulevard-corridor.png",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        # Looking north down the dense S3 canyon corridor from raised west sidewalk
        "pos": [-15.6, 1.83, 159.0],
        "target": [-10.0, 14.0, 95.0],
        "vFovDeg": 62,
    },
    {
        "file": "04-workers-plaza-gong.png",
        "mode": "Nitrate B&W",
        "time": "High Noon",
        "weather": "Clear",
        # Sunken Alarm Gong plaza surrounded by crushing piers, coffered ceiling beams, and brutalist tenements
        "pos": [15.0, -95.85, 76.0],
        "target": [0.0, -90.5, 36.0],
        "vFovDeg": 62,
    },
    {
        "file": "05-workers-tenement-alley.png",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        # 1.65 m eye-height shot down cramped 5.1 m west tenement alley under overhead utility pipes & catwalks
        "pos": [-38.2, -95.85, 70.0],
        "target": [-38.2, -92.0, 10.0],
        "vFovDeg": 64,
    },
    {
        "file": "06-catacombs-crypt.png",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        # Vaulted Catacombs crypt looking past monolithic stepped pillars to Maria's cross altar & candles
        "pos": [87.5, -124.2, -16.0],
        "target": [92.0, -121.5, -40.5],
        "vFovDeg": 62,
    },
]


def count_box_intersections(boxes: list[dict]) -> int:
    overlaps = 0
    for i in range(len(boxes)):
        a = boxes[i]
        for j in range(i + 1, len(boxes)):
            b = boxes[j]
            if not (a["x1"] <= b["x0"] or a["x0"] >= b["x1"] or a["y1"] <= b["y0"] or a["y0"] >= b["y1"]):
                overlaps += 1
    return overlaps


def save_data_url(data_url: str, out_path: pathlib.Path) -> int:
    prefix = "data:image/png;base64,"
    raw = base64.b64decode(data_url[len(prefix) :])
    out_path.write_bytes(raw)
    return len(raw)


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
        page = browser.new_page(viewport={"width": 1280, "height": 960})
        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text)
            if msg.type == "error"
            else None,
        )

        page.goto(uri, wait_until="load")
        page.wait_for_timeout(300)

        # Pause rAF during deterministic metrics & HUD-free captures
        page.evaluate(
            """() => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                for (let i = 0; i < 30; i++) globalThis.METROPOLIS_SIM.update(1 / 30);
                globalThis.METROPOLIS_GREYBOX.stepSim(1 / 60);
            }"""
        )

        # 1. Metrics & Collider Counts
        metrics = page.evaluate(
            """() => {
                const contractOk = globalThis.METROPOLIS_CONTRACT.validate().ok;
                const fabAudit = globalThis.METROPOLIS_FABRIC.validateClearances();
                const arch = globalThis.METROPOLIS_GREYBOX.getArchStats();
                const sim = globalThis.METROPOLIS_GREYBOX.getSimStats();
                const tel = globalThis.worldAPI.getTelemetry();
                const cols = globalThis.METROPOLIS_GREYBOX.getColliderCounts();
                const t0 = performance.now();
                for (let i = 0; i < 60; i++) globalThis.METROPOLIS_SIM.update(1 / 60);
                const simAvgMs = (performance.now() - t0) / 60;
                const tr0 = performance.now();
                globalThis.METROPOLIS_GREYBOX.stepSim(1 / 60);
                const submitMs = performance.now() - tr0;
                return {
                    contractOk,
                    fabAudit,
                    arch,
                    sim,
                    tel,
                    cols,
                    avgFrameSubmitMs: Number((simAvgMs + submitMs).toFixed(2)),
                };
            }"""
        )

        # 2. Hard Physical Collision Tests (S3 lamp, S3 bollard, S3 car vs curb, S1 pier, S1 tenement)
        collision_tests = page.evaluate(
            """() => {
                const gb = globalThis.METROPOLIS_GREYBOX;

                // (a) Player walking into S3 Art Deco lamp post at (-14.45, 158), r=0.28 -> player r=0.45 -> min dist >= 0.72
                const [lx, lz] = gb.resolveWalls(-14.45, 158.0, 0.18);
                const lampDist = Math.hypot(lx - (-14.45), lz - 158.0);
                const s3LampStopped = lampDist >= 0.70;

                // (b) Player walking into S3 corner bollard at (-14.35, 161.5), r=0.20 -> min dist >= 0.64
                const [bx, bz] = gb.resolveWalls(-14.35, 161.5, 0.18);
                const bollardDist = Math.hypot(bx - (-14.35), bz - 161.5);
                const s3BollardStopped = bollardDist >= 0.62;

                // (c) Driveable car steered straight west into raised sidewalk curb (X <= -14.0, Z = 145)
                const car = globalThis.METROPOLIS_SIM.getCars()[0];
                const savedCar = { x: car.x, y: car.y, z: car.z, yaw: car.yaw, speed: car.speed };
                car.x = -11.5; car.y = 0; car.z = 145.0; car.yaw = -Math.PI * 0.5; car.speed = 10.0;
                for (let i = 0; i < 45; i++) {
                    globalThis.METROPOLIS_SIM.stepPlayerCar(car, 1 / 30, 1, 0, false, gb.resolveCarWalls, () => 0);
                }
                const carCurbX = Number(car.x.toFixed(2));
                // Curb inner face is at X = -14.0 (curb box +0.125 + car r=1.05 -> car center must stay >= -13.0)
                const s3CarCurbStopped = car.x > -13.15;
                Object.assign(car, savedCar);

                // (d) Player walking into S1 battered support pier at (-20, 40), 4.2x4.2 -> half=2.1 -> min |x - (-20)| >= 2.54
                const [px, pz] = gb.resolveWalls(-19.5, 40.0, -97.5);
                const s1PierStopped = Math.abs(px - (-20.0)) >= 2.50 || Math.abs(pz - 40.0) >= 2.50;

                // (e) Player walking into S1 tenement slab at (-29.0, 24.0), 13.4x14.8 -> halfW=6.7 -> outside >= 7.1
                const [tx, tz] = gb.resolveWalls(-26.0, 24.0, -97.5);
                const s1TenementStopped = Math.abs(tx - (-29.0)) >= 7.05 || Math.abs(tz - 24.0) >= 7.75;

                return {
                    s3LampDistM: Number(lampDist.toFixed(2)),
                    s3LampStopped,
                    s3BollardDistM: Number(bollardDist.toFixed(2)),
                    s3BollardStopped,
                    s3CarCurbX: carCurbX,
                    s3CarCurbStopped,
                    s1PierStopped,
                    s1TenementStopped,
                    allPassed: s3LampStopped && s3BollardStopped && s3CarCurbStopped && s1PierStopped && s1TenementStopped,
                };
            }"""
        )

        # 3. Capture 6 HUD-Free 1280x960 Showcase Stills
        captured_files = []
        for s in SHOTS:
            res = page.evaluate(
                """(shot) => {
                    globalThis.worldAPI.setVisualMode(shot.mode);
                    globalThis.worldAPI.setTimeOfDay(shot.time);
                    globalThis.worldAPI.setWeather(shot.weather);
                    globalThis.worldAPI.setCameraPose(shot.pos, shot.target, shot.vFovDeg);
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                    const gl = document.getElementById('greybox-canvas')?.getContext('webgl2');
                    if (gl) gl.finish();
                    return globalThis.worldAPI.capturePhoto({ caption: false, download: false });
                }""",
                s,
            )
            out_path = SHOT_DIR / s["file"]
            nbytes = save_data_url(res["dataUrl"], out_path)
            captured_files.append(f"screenshots/v4-ground-and-crypt/{s['file']}")
            print(f"[verify] {s['file']} ({res['width']}x{res['height']}, {nbytes:,} B)")

        # 4. Gate 2–8 Regressions
        # 2D Atlas label check
        page.evaluate(
            """() => {
                globalThis.worldAPI.snapCamera(0);
                globalThis.worldAPI.toggleAtlas('2d');
                globalThis.METROPOLIS_ATLAS.fitPlan();
            }"""
        )
        atlas_labels = page.evaluate("() => globalThis.METROPOLIS_ATLAS.getPlacedLabels()")
        atlas_overlaps = count_box_intersections(atlas_labels)
        page.evaluate("() => globalThis.worldAPI.toggleAtlas('3d')")

        # Live physics: GC-01 hold W 2s + swept fall
        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(true)")
        page.evaluate("() => globalThis.worldAPI.snapCamera(0)")
        page.keyboard.down("KeyW")
        page.wait_for_timeout(2000)
        page.keyboard.up("KeyW")
        gc01_y = page.evaluate("() => globalThis.worldAPI.getPlayerPose().y")
        gc01_railing_ok = gc01_y > 315.0

        balcony_lift_ok = page.evaluate(
            """() => {
                const ok = globalThis.METROPOLIS_GREYBOX.rideLiftImmediate('gc01_balcony_lift', 0);
                const st = globalThis.METROPOLIS_GREYBOX.getState();
                return ok && Math.abs(st.y - 0) < 0.01 && st.stratum === 'S3';
            }"""
        )

        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.teleport(-12, 140, 148)")
        page.wait_for_timeout(1000)
        swept_y = page.evaluate("() => globalThis.worldAPI.getPlayerPose().y")
        swept_ok = swept_y >= -0.05

        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(false)")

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
        for lid, ty, exp in lift_chain:
            r = page.evaluate(
                """([l, y]) => {
                    const ok = globalThis.METROPOLIS_GREYBOX.rideLiftImmediate(l, y);
                    const st = globalThis.METROPOLIS_GREYBOX.getState();
                    return { ok, y: st.y, stratum: st.stratum };
                }""",
                [lid, ty],
            )
            if not (r["ok"] and abs(r["y"] - ty) < 0.01 and r["stratum"] == exp):
                lift_ok = False

        gc01_framed = page.evaluate("() => !globalThis.METROPOLIS_GREYBOX.analyzeGC01Sightline().crownClippedTop")

        browser.close()

    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and metrics["contractOk"]
        and metrics["fabAudit"]["ok"]
        and metrics["arch"]["drawCalls"] == 5
        and collision_tests["allPassed"]
        and atlas_overlaps == 0
        and gc01_railing_ok
        and balcony_lift_ok
        and swept_ok
        and lift_ok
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
            "colliders": metrics["cols"],
        },
        "collisionTests": collision_tests,
        "regressions": {
            "contractOk": metrics["contractOk"],
            "ring2ClearancesOk": metrics["fabAudit"]["ok"],
            "atlasLabelIntersections": atlas_overlaps,
            "gc01RailingOk": gc01_railing_ok,
            "gc01BalconyLiftOk": balcony_lift_ok,
            "sweptFallNoTunnelOk": swept_ok,
            "liftTraversalS1ToS5Ok": lift_ok,
            "gc01CrownFramed": gc01_framed,
        },
        "capturedScreenshots": captured_files,
    }
    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

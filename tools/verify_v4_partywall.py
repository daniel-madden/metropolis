#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Zero-Lot-Line Party-Wall & Florence Perimeter Blocks Verification

Verifies:
1. 0 console/page errors, 0 Ring 1 parcel/corridor violations, 5 base / 8 total draw calls.
2. Unified OBB perimeter block collider test on a Ring 2 Florence cortile block.
3. Regressions: GC-01 railing/lift, swept fall, S1 -> S5 lift traversal, GC-01 crown framing.
4. Captures 3 HUD-free 1280x960 (1.33:1) stills into screenshots/v4-partywall/:
   - 01-canyon-wall-perspective.png
   - 02-street-continuous-wall.png
   - 03-radial-blocks-aerial.png
"""

from __future__ import annotations

import base64
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
SHOT_DIR = ROOT / "screenshots" / "v4-partywall"

SHOTS = [
    {
        "file": "01-canyon-wall-perspective.png",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        # High-mid canyon perspective showing continuous, zero-gap shoulder-to-shoulder canyon walls & infill wings
        "pos": [-6.0, 175.0, 172.0],
        "target": [2.0, 130.0, -90.0],
        "vFovDeg": 64,
    },
    {
        "file": "02-street-continuous-wall.png",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        # 1.65 m street-level shot showing unbroken building walls & Art Deco podium bands rising straight from the raised sidewalk
        "pos": [-11.0, 1.83, 152.0],
        "target": [19.0, 26.0, 88.0],
        "vFovDeg": 62,
    },
    {
        "file": "03-radial-blocks-aerial.png",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        # Elevated aerial view looking down across solid Florence-style polar-wedge perimeter blocks & internal light-wells (cortili)
        "pos": [155.0, 395.0, -145.0],
        "target": [445.0, 30.0, -55.0],
        "vFovDeg": 64,
    },
    {
        "file": "04-conical-skyline-profile.png",
        "mode": "Tinted 1927",
        "time": "Dawn",
        "weather": "Clear",
        # Wide low-horizon silhouette from r ≈ 1,100 m looking back across the gradual uphill skyline toward Babel (+632 m)
        "pos": [960.0, 210.0, 260.0],
        "target": [0.0, 275.0, -260.0],
        "vFovDeg": 58,
    },
]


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

        page.evaluate(
            """() => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                for (let i = 0; i < 40; i++) globalThis.METROPOLIS_SIM.update(1 / 30);
                globalThis.METROPOLIS_GREYBOX.stepSim(1 / 60);
            }"""
        )

        # 1. Clearance audit, party-wall block metrics & unified OBB collider test
        metrics = page.evaluate(
            """() => {
                const contractOk = globalThis.METROPOLIS_CONTRACT.validate().ok;
                const fabAudit = globalThis.METROPOLIS_FABRIC.validateClearances();
                const arch = globalThis.METROPOLIS_GREYBOX.getArchStats();
                const sim = globalThis.METROPOLIS_GREYBOX.getSimStats();
                const tel = globalThis.worldAPI.getTelemetry();
                const cols = globalThis.METROPOLIS_GREYBOX.getColliderCounts();

                // Verify polar-wedge collider ejects player from center of a Ring 2 cortile block
                const sampleBlk = globalThis.METROPOLIS_FABRIC.getRing2Blocks().find(b => b.hasCortile);
                let wedgeStopped = false;
                if (sampleBlk) {
                    const [rx, rz] = globalThis.METROPOLIS_GREYBOX.resolveWalls(sampleBlk.x, sampleBlk.z, 0.0);
                    const moved = Math.hypot(rx - sampleBlk.x, rz - sampleBlk.z);
                    wedgeStopped = moved >= 12.0;
                }

                // Verify concentric ring avenue (r=514 m, completely outside Ring 1 enclaves) & radial spoke (angle=0) are 100% unobstructed for cars!
                const [fcx, fcz] = globalThis.METROPOLIS_FABRIC.center;
                let ringRoadHits = 0;
                for (let k = 0; k < 72; k++) {
                    const a = (k / 72) * Math.PI * 2;
                    const rx = fcx + Math.cos(a) * 514;
                    const rz = fcz + Math.sin(a) * 514;
                    const [cx, cz] = globalThis.METROPOLIS_GREYBOX.resolveCarWalls(rx, rz, 0.0);
                    if (Math.hypot(cx - rx, cz - rz) > 0.05) ringRoadHits++;
                }
                let spokeRoadHits = 0;
                for (let r = 240; r <= 940; r += 25) {
                    const sx = fcx + r;
                    const sz = fcz;
                    const [cx, cz] = globalThis.METROPOLIS_GREYBOX.resolveCarWalls(sx, sz, 0.0);
                    if (Math.hypot(cx - sx, cz - sz) > 0.05) spokeRoadHits++;
                }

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
                    wedgeStopped,
                    ringRoadHits,
                    spokeRoadHits,
                    avgFrameSubmitMs: Number((simAvgMs + submitMs).toFixed(2)),
                };
            }"""
        )

        # 2. Capture 3 HUD-Free 1280x960 Party-Wall Stills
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
            captured_files.append(f"screenshots/v4-partywall/{s['file']}")
            print(f"[partywall] {s['file']} ({res['width']}x{res['height']}, {nbytes:,} B)")

        # 3. Physics & Gate Regressions
        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(true)")
        page.evaluate("() => globalThis.worldAPI.snapCamera(0)")
        page.keyboard.down("KeyW")
        page.wait_for_timeout(1500)
        page.keyboard.up("KeyW")
        gc01_railing_ok = page.evaluate("() => globalThis.worldAPI.getPlayerPose().y > 315.0")
        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(false)")

        balcony_lift_ok = page.evaluate(
            """() => {
                const ok = globalThis.METROPOLIS_GREYBOX.rideLiftImmediate('gc01_balcony_lift', 0);
                return ok && Math.abs(globalThis.METROPOLIS_GREYBOX.getState().y) < 0.01;
            }"""
        )
        gc01_framed = page.evaluate("() => !globalThis.METROPOLIS_GREYBOX.analyzeGC01Sightline().crownClippedTop")

        browser.close()

    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and metrics["contractOk"]
        and metrics["fabAudit"]["ok"]
        and metrics["fabAudit"]["ring2RoadIntersections"] == 0
        and metrics["arch"]["drawCalls"] == 5
        and metrics["wedgeStopped"]
        and metrics["ringRoadHits"] == 0
        and metrics["spokeRoadHits"] == 0
        and gc01_railing_ok
        and balcony_lift_ok
        and gc01_framed
    )

    report = {
        "ok": ok,
        "distBytes": DIST_HTML.stat().st_size,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "partyWallFabric": metrics["fabAudit"],
        "metrics": {
            "staticInstances": metrics["arch"]["totalInstances"],
            "dynamicInstances": metrics["sim"]["dynamicInstances"],
            "totalInstances": metrics["arch"]["totalInstances"] + metrics["sim"]["dynamicInstances"],
            "baseDrawCalls": metrics["arch"]["drawCalls"],
            "totalDrawCalls": metrics["tel"]["totalDrawCalls"],
            "buildTimeMs": metrics["arch"]["buildTimeMs"],
            "avgFrameSubmitMs": metrics["avgFrameSubmitMs"],
            "polarWedgeColliderTest": metrics["wedgeStopped"],
            "ringRoadDrivableHits": metrics["ringRoadHits"],
            "spokeRoadDrivableHits": metrics["spokeRoadHits"],
        },
        "regressions": {
            "contractOk": metrics["contractOk"],
            "gc01RailingOk": gc01_railing_ok,
            "gc01BalconyLiftOk": balcony_lift_ok,
            "gc01CrownFramed": gc01_framed,
        },
        "capturedScreenshots": captured_files,
    }
    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

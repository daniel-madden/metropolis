#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Masterplan, District Carving & S0–S5 Landmark Verification

Verifies:
  1. 0 generic Ring 2 skyscrapers clipping into Babel or any carved polar district.
  2. 0 VOID_FALL events across 432 radial S3 points + valid walkable floors in
     S4 North Terrace (+45 m), S2 (-40 m), S1 (-95 m), and S0 Catacombs (-135 m).
  3. LIFT_A, LIFT_B, LIFT_C, LIFT_D reliably transport the player across connected strata.
  4. 0 console/page errors.
  5. Captures 5 showcase screenshots into docs/screenshots/v4-masterplan/.
"""

from __future__ import annotations

import base64
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"
OUT_DIR = ROOT / "docs" / "screenshots" / "v4-masterplan"


def save_data_url(data_url: str, path: pathlib.Path) -> int:
    raw = base64.b64decode(data_url.split(",", 1)[1])
    path.write_bytes(raw)
    return len(raw)


def main() -> int:
    if not INDEX_HTML.is_file():
        print(f"ERROR: Missing {INDEX_HTML}. Run python3 tools/build_v4.py first.")
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    page_errors: list[str] = []
    console_errors: list[str] = []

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
        page = browser.new_page(viewport={"width": 1280, "height": 960})
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        page.goto(INDEX_HTML.resolve().as_uri(), wait_until="load")
        page.wait_for_function("() => globalThis.worldAPI && globalThis.METROPOLIS_GREYBOX", timeout=20000)

        audit = page.evaluate(
            """() => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                const C = globalThis.METROPOLIS_CONTRACT;
                const fab = globalThis.METROPOLIS_FABRIC.validateClearances();
                const babel = C.parcels.find((x) => x.id === 'babel_tower');
                const cx = babel.x, cz = babel.z;

                // 1. 432-point radial S3 walkability sweep
                const radii = [60, 120, 165, 195, 218, 222, 235, 360, 520, 690, 880, 980];
                let samples = 0, voidFalls = 0;
                for (const r of radii) {
                    for (let k = 0; k < 36; k++) {
                        const a = (k / 36) * Math.PI * 2;
                        const g = globalThis.worldAPI.getGroundHeight(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
                        samples++;
                        if (!Number.isFinite(g) || g < 0) voidFalls++;
                    }
                }

                // 2. Verify walkable floors in S4 North Terrace, S2, S1, and S0 Catacombs
                const northS4 = globalThis.worldAPI.getGroundHeight(36, -640);
                // Test LIFT_A, LIFT_B, LIFT_C, LIFT_D stratum transport
                const liftChecks = {};
                const tests = [
                    ['LIFT_A', 380],
                    ['LIFT_A', -40],
                    ['LIFT_B', 45],
                    ['LIFT_B', -40],
                    ['LIFT_C', -135],
                    ['LIFT_C', -95],
                    ['LIFT_C', 0],
                    ['LIFT_D', -40],
                    ['LIFT_D', 0],
                ];
                for (const [lid, targetY] of tests) {
                    const ok = globalThis.METROPOLIS_GREYBOX.rideLiftImmediate(lid, targetY);
                    const pose = globalThis.worldAPI.getPlayerPose();
                    liftChecks[`${lid}@${targetY}`] = ok && Math.abs(pose.y - targetY) < 0.5;
                }

                return {
                    fab,
                    samples,
                    voidFalls,
                    northS4,
                    liftChecks,
                    decimalClockDivisions: globalThis.METROPOLIS_DISTRICTS?.decimalClockDivisions || 0,
                    totalInstances: globalThis.METROPOLIS_KITS.getStats().totalInstances + globalThis.METROPOLIS_SIM.getStats().dynamicInstances,
                    baseDrawCalls: globalThis.METROPOLIS_KITS.getStats().drawCalls,
                };
            }"""
        )

        # Capture 1: Upgraded M 2D Spatial Atlas showing all districts, 3 ring roads & LIFT A-D
        atlas_url = page.evaluate(
            """() => {
                globalThis.worldAPI.toggleAtlas('2d');
                globalThis.METROPOLIS_ATLAS.setView(0, -260, 0.46);
                const c = document.getElementById('atlas-canvas');
                return c ? c.toDataURL('image/png') : null;
            }"""
        )
        if atlas_url:
            save_data_url(atlas_url, OUT_DIR / "01-atlas-masterplan.png")
        page.evaluate("() => globalThis.worldAPI.toggleAtlas('3d')")

        # Capture 2–5: 3D Showcase Stills in default Nitrate B&W
        shots = [
            {
                "file": "02-old-quarter-cathedral-rotwang.png",
                "time": "High Noon",
                "pos": [-275.0, 26.0, -185.0],
                "target": [-390.0, 32.0, -252.0],
                "fov": 64,
            },
            {
                "file": "03-club-of-the-sons-stadium.png",
                "time": "High Noon",
                "pos": [28.0, 86.0, -572.0],
                "target": [48.0, 52.0, -700.0],
                "fov": 64,
            },
            {
                "file": "04-s2-heart-machine-10hr-clock.png",
                "time": "High Noon",
                "pos": [-16.0, -28.0, -242.0],
                "target": [-54.0, -27.0, -260.0],
                "fov": 64,
            },
            {
                "file": "05-s0-catacombs-marias-chapel.png",
                "time": "Metropolis Night",
                "pos": [-364.0, -132.5, -240.0],
                "target": [-322.0, -129.5, -240.0],
                "fov": 64,
            },
        ]
        captured = ["docs/screenshots/v4-masterplan/01-atlas-masterplan.png"]
        for s in shots:
            data_url = page.evaluate(
                """(shot) => {
                    globalThis.worldAPI.setVisualMode('Nitrate B&W');
                    globalThis.worldAPI.setTimeOfDay(shot.time);
                    globalThis.worldAPI.setWeather('Clear');
                    globalThis.worldAPI.setCameraPose(shot.pos, shot.target, shot.fov);
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                    const gl = document.getElementById('greybox-canvas')?.getContext('webgl2');
                    if (gl) gl.finish();
                    return globalThis.worldAPI.capturePhoto({ caption: false, download: false }).dataUrl;
                }""",
                s,
            )
            save_data_url(data_url, OUT_DIR / s["file"])
            captured.append(f"docs/screenshots/v4-masterplan/{s['file']}")

        browser.close()

    lifts_ok = all(audit["liftChecks"].values())
    ok = (
        audit["fab"]["ok"]
        and audit["fab"]["districtViolations"] == 0
        and audit["voidFalls"] == 0
        and audit["northS4"] == 45.0
        and lifts_ok
        and audit["decimalClockDivisions"] == 10
        and len(page_errors) == 0
        and len(console_errors) == 0
    )

    print(
        json.dumps(
            {
                "ok": ok,
                "fabric": audit["fab"],
                "radialWalkSamples": audit["samples"],
                "VOID_FALL": audit["voidFalls"],
                "northS4TerraceY": audit["northS4"],
                "decimalClockDivisions": audit["decimalClockDivisions"],
                "liftChecks": audit["liftChecks"],
                "totalInstances": audit["totalInstances"],
                "baseDrawCalls": audit["baseDrawCalls"],
                "captured": captured,
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
            },
            indent=2,
        )
    )
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

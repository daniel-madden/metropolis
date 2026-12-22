#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Release Gallery Capture Suite (Default Nitrate B&W)

Verifies that dist/metropolis-v4.html boots cleanly in default Nitrate B&W
silver-gelatin grading with 0 console/page errors, and captures 10 HUD-free
1280x960 (1.33:1 Academy matte) release stills into screenshots/v4/.
"""

from __future__ import annotations

import base64
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
OUT_DIR = ROOT / "screenshots" / "v4"

SHOTS = [
    # Film-Still & Poster Compositions
    {
        "file": "01-grand-canyon-babel-day.png",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 0,
    },
    {
        "file": "02-night-skyline-searchlights.png",
        "time": "Metropolis Night",
        "weather": "Clear",
        "snapCamera": 0,
    },
    {
        "file": "03-conical-city-profile.png",
        "time": "Dawn",
        "weather": "Clear",
        "pos": [960.0, 210.0, 260.0],
        "target": [0.0, 275.0, -260.0],
        "vFovDeg": 58,
    },
    {
        "file": "04-street-canyon-aframe.png",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [-11.8, 1.83, 168.5],
        "target": [-12.5, 16.0, 95.0],
        "vFovDeg": 62,
    },
    {
        "file": "05-stadium-schufftan-vista.png",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 4,
    },
    {
        "file": "06-heart-machine-moloch.png",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [0.0, -43.5, -228.0],
        "target": [0.0, -33.0, -260.0],
        "vFovDeg": 60,
    },
    {
        "file": "07-workers-city-crypt.png",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [15.0, -95.85, 76.0],
        "target": [0.0, -90.5, 36.0],
        "vFovDeg": 62,
    },
    # Full-City Aerial Survey
    {
        "file": "08-aerial-radial-honeycomb.png",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [155.0, 395.0, -145.0],
        "target": [445.0, 30.0, -55.0],
        "vFovDeg": 64,
    },
    {
        "file": "09-aerial-babel-star-deck.png",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [152.0, 428.0, -98.0],
        "target": [0.0, 355.0, -260.0],
        "vFovDeg": 58,
    },
    {
        "file": "10-aerial-night-megalopolis.png",
        "time": "Metropolis Night",
        "weather": "Clear",
        "pos": [420.0, 560.0, 240.0],
        "target": [0.0, 120.0, -260.0],
        "vFovDeg": 66,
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

    OUT_DIR.mkdir(parents=True, exist_ok=True)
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

        boot = page.evaluate(
            """() => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                for (let i = 0; i < 40; i++) globalThis.METROPOLIS_SIM.update(1 / 30);
                globalThis.METROPOLIS_GREYBOX.stepSim(1 / 60);
                return {
                    defaultVisualMode: globalThis.worldAPI.getTelemetry().visualMode,
                    arch: globalThis.METROPOLIS_GREYBOX.getArchStats(),
                    sim: globalThis.METROPOLIS_GREYBOX.getSimStats(),
                    fab: globalThis.METROPOLIS_FABRIC.validateClearances(),
                };
            }"""
        )

        captured = []
        for s in SHOTS:
            res = page.evaluate(
                """(shot) => {
                    // Use default Nitrate B&W (never override visual mode!)
                    globalThis.worldAPI.setTimeOfDay(shot.time);
                    globalThis.worldAPI.setWeather(shot.weather);
                    if (typeof shot.snapCamera === 'number') {
                        globalThis.worldAPI.snapCamera(shot.snapCamera);
                    } else {
                        globalThis.worldAPI.setCameraPose(shot.pos, shot.target, shot.vFovDeg);
                    }
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                    const gl = document.getElementById('greybox-canvas')?.getContext('webgl2');
                    if (gl) gl.finish();
                    return globalThis.worldAPI.capturePhoto({ caption: false, download: false });
                }""",
                s,
            )
            out_path = OUT_DIR / s["file"]
            nbytes = save_data_url(res["dataUrl"], out_path)
            captured.append(f"screenshots/v4/{s['file']}")
            print(f"[v4-gallery] {s['file']} ({res['width']}x{res['height']}, {nbytes:,} B)")

        browser.close()

    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and boot["defaultVisualMode"] == "Nitrate B&W"
        and boot["fab"]["ok"]
        and len(captured) == 10
    )

    report = {
        "ok": ok,
        "defaultVisualMode": boot["defaultVisualMode"],
        "distBytes": DIST_HTML.stat().st_size,
        "totalInstances": boot["arch"]["totalInstances"] + boot["sim"]["dynamicInstances"],
        "baseDrawCalls": boot["arch"]["drawCalls"],
        "ring2Blocks": boot["fab"]["ring2BlockCount"],
        "ring2PartyWallLots": boot["fab"]["ring2PartyWallLots"],
        "ring2RoadIntersections": boot["fab"]["ring2RoadIntersections"],
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "captured": captured,
    }
    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

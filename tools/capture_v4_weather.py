#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Procedural Sky, Sun/Moon Phases, Babel Sundial & Weather Verification

Verifies:
  - 0 console/page errors in default Nitrate B&W grading
  - Underground weather culling (Rain & Snow stay 100% culled in S1 & S2, active on S3+)
  - Captures 6 HUD-free 1280x960 (1.33:1 Academy matte) stills into screenshots/v4-weather/
"""

from __future__ import annotations

import base64
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
OUT_DIR = ROOT / "screenshots" / "v4-weather"

SHOTS = [
    {
        "file": "01-day-clouds-sun.png",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 0,
    },
    {
        "file": "02-dusk-babel-sundial.png",
        "time": "Dusk",
        "weather": "Clear",
        # Dusk sunDir = [-0.76, 0.24, 0.60] -> Babel shadow sweeps along (+0.76, -0.60) from (0,-260) toward (650,-770)
        "pos": [660.0, 540.0, -120.0],
        "target": [160.0, 95.0, -450.0],
        "vFovDeg": 68,
    },
    {
        "file": "03-night-moon-phase.png",
        "time": "Metropolis Night",
        "weather": "Clear",
        # Moon at [0.35, 0.47, -0.81]: Babel crown on left-center, crisp phased moon upper-right in clear sky
        "pos": [-140.0, 320.0, 260.0],
        "target": [95.0, 580.0, -260.0],
        "vFovDeg": 68,
    },
    {
        "file": "04-street-rain-night.png",
        "time": "Metropolis Night",
        "weather": "Rain",
        "pos": [-11.5, 1.85, 168.0],
        "target": [-3.0, 5.0, 65.0],
        "vFovDeg": 62,
    },
    {
        "file": "05-canyon-snow-day.png",
        "time": "High Noon",
        "weather": "Snow",
        "snapCamera": 0,
    },
    {
        "file": "06-aerial-overcast-storm.png",
        "time": "High Noon",
        "weather": "Overcast",
        "pos": [185.0, 380.0, 190.0],
        "target": [340.0, 145.0, -260.0],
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
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
        )

        page.goto(uri, wait_until="load")
        page.wait_for_function("() => globalThis.worldAPI && globalThis.METROPOLIS_GREYBOX", timeout=20000)

        boot = page.evaluate(
            """() => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                const ld = globalThis.worldAPI.getLookDevState();
                const arch = globalThis.METROPOLIS_KITS.getStats();
                const sim = globalThis.METROPOLIS_SIM.getStats();
                return {
                    defaultVisualMode: ld.visualMode,
                    weatherPresets: globalThis.METROPOLIS_LOOKDEV.WEATHER_PRESETS,
                    totalInstances: arch.totalInstances + sim.dynamicInstances,
                    baseDrawCalls: arch.drawCalls,
                };
            }"""
        )

        # Verify underground weather culling (S1 & S2 stay 100% dry, S3+ gets precip)
        culling = page.evaluate(
            """() => {
                const results = {};
                // Rain in S1 (GC-08: Workers' City y = -95.85 m)
                globalThis.worldAPI.setWeather('Rain');
                globalThis.worldAPI.snapCamera(7);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                results.rainInS1 = globalThis.worldAPI.getLookDevState().precipActive;

                // Snow in S2 (GC-07: Heart Machine y = -46.35 m)
                globalThis.worldAPI.setWeather('Snow');
                globalThis.worldAPI.snapCamera(6);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                results.snowInS2 = globalThis.worldAPI.getLookDevState().precipActive;

                // Rain on S3 surface (GC-02: Grand Boulevard y = 1.65 m)
                globalThis.worldAPI.setWeather('Rain');
                globalThis.worldAPI.snapCamera(1);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                results.rainOnS3 = globalThis.worldAPI.getLookDevState().precipActive;
                results.rainDrawCalls = globalThis.worldAPI.getLookDevState().extraDrawCalls;
                return results;
            }"""
        )

        captured: list[str] = []
        for s in SHOTS:
            res = page.evaluate(
                """(shot) => {
                    globalThis.worldAPI.setTimeOfDay(shot.time);
                    globalThis.worldAPI.setWeather(shot.weather);
                    if (typeof shot.snapCamera === 'number') {
                        globalThis.worldAPI.snapCamera(shot.snapCamera);
                    } else {
                        globalThis.worldAPI.setCameraPose(shot.pos, shot.target, shot.vFovDeg);
                    }
                    // Advance time slightly so clouds/rain/snow are mid-motion
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.25);
                    const gl = document.getElementById('greybox-canvas')?.getContext('webgl2');
                    if (gl) gl.finish();
                    return globalThis.worldAPI.capturePhoto({ caption: false, download: false });
                }""",
                s,
            )
            out_path = OUT_DIR / s["file"]
            nbytes = save_data_url(res["dataUrl"], out_path)
            captured.append(f"screenshots/v4-weather/{s['file']}")
            print(f"[weather] {s['file']} ({res['width']}x{res['height']}, {nbytes:,} B)")

        browser.close()

    culling_ok = (
        culling["rainInS1"] is False
        and culling["snowInS2"] is False
        and culling["rainOnS3"] is True
    )
    ok = (
        len(page_errors) == 0
        and len(console_errors) == 0
        and boot["defaultVisualMode"] == "Nitrate B&W"
        and culling_ok
        and len(captured) == 6
    )

    report = {
        "ok": ok,
        "defaultVisualMode": boot["defaultVisualMode"],
        "weatherPresets": boot["weatherPresets"],
        "totalInstances": boot["totalInstances"],
        "baseDrawCalls": boot["baseDrawCalls"],
        "undergroundCulling": culling,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "captured": captured,
    }
    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

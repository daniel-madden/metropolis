#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Heroic Film-Still Gallery Capture Suite

Captures 22 HUD-free 1280x960 (1.33:1 Academy ratio) stills across all 5 vertical
strata plus 2D Spatial Atlas blueprint plates into screenshots/v4-gallery/.

Every 3D frame is captured directly from the native 1280x960 WebGL 2 canvas via
worldAPI.capturePhoto({ caption: false, download: false }) with zero HUD chrome,
zero [E] prompts, and zero dev readouts.
"""

from __future__ import annotations

import base64
import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"
GALLERY_DIR = ROOT / "screenshots" / "v4-gallery"

# 20 Heroic 3D Stills (1280x960 · 1.33:1)
SHOTS_3D = [
    # Stratum V — Pinnacle & Skyline
    {
        "file": "01-gc01-grand-canyon-day.png",
        "title": "GC-01 Opening Grand Canyon & Babel Vista (Day)",
        "stratum": "S5 · Pinnacle & Skyline",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 0,
        "pos": [0, 321.68, 187.53],
        "target": [-14, 325, -260],
        "vFovDeg": 72,
    },
    {
        "file": "02-gc01-grand-canyon-night.png",
        "title": "GC-01 Opening Grand Canyon & Babel Vista (Metropolis Night)",
        "stratum": "S5 · Pinnacle & Skyline",
        "mode": "Tinted 1927",
        "time": "Metropolis Night",
        "weather": "Clear",
        "snapCamera": 0,
        "pos": [0, 321.68, 187.53],
        "target": [-14, 325, -260],
        "vFovDeg": 72,
    },
    {
        "file": "03-gc01-grand-canyon-ink.png",
        "title": "GC-01 Grand Canyon Charcoal Study (Kettelhut Ink)",
        "stratum": "S5 · Pinnacle & Skyline",
        "mode": "Kettelhut Ink",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 0,
        "pos": [0, 321.68, 187.53],
        "target": [-14, 325, -260],
        "vFovDeg": 72,
    },
    {
        "file": "04-babel-star-deck-aerial.png",
        "title": "Babel +340 m Five-Pointed Star Airfield Deck & Biplanes",
        "stratum": "S5 · Pinnacle & Skyline",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [152, 428, -98],
        "target": [0, 355, -260],
        "vFovDeg": 58,
    },
    {
        "file": "05-babel-crown-low-angle.png",
        "title": "New Tower of Babel +632 m Crown & Corbels (Low Angle)",
        "stratum": "S5 · Pinnacle & Skyline",
        "mode": "Tinted 1927",
        "time": "Dawn",
        "weather": "Clear",
        "pos": [76, 344, -172],
        "target": [0, 515, -260],
        "vFovDeg": 68,
    },
    # Stratum IV — Upper City & Transit
    {
        "file": "06-hochbahn-aframe-crossing.png",
        "title": "Hochbahn Sky-Rail & A-Frame Pier Crossing",
        "stratum": "S4 · Upper City & Transit",
        "mode": "Nitrate B&W",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 3,
        "pos": [-6, 62, 138],
        "target": [0, 74, 48],
        "vFovDeg": 54,
    },
    {
        "file": "07-skybridges-canyon-vertigo.png",
        "title": "Grand Canyon Skybridges Vertigo Plunge",
        "stratum": "S4 · Upper City & Transit",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [6, 305, 164],
        "target": [-4, 82, 76],
        "vFovDeg": 64,
    },
    {
        "file": "08-radial-city-dusk.png",
        "title": "Radial Megalopolis Skyline Panorama (Dusk)",
        "stratum": "S4 · Upper City & Transit",
        "mode": "Tinted 1927",
        "time": "Dusk",
        "weather": "Clear",
        "pos": [88, 342, -195],
        "target": [380, 140, 80],
        "vFovDeg": 62,
    },
    # Stratum III — Historical Enclaves & Street Deck
    {
        "file": "09-grand-boulevard-street.png",
        "title": "Grand Boulevard Street Canyon, Motorcars & Pedestrians",
        "stratum": "S3 · Historical Enclaves & Street Deck",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [-9, 4.2, 158],
        "target": [0, 44, 20],
        "vFovDeg": 62,
    },
    {
        "file": "10-stadium-schufftan-vista.png",
        "title": "Club of the Sons Stadium Schüfftan Vista",
        "stratum": "S3 · Historical Enclaves & Street Deck",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 4,
        "pos": [-176, 24.08, 146],
        "target": [0, 260, -260],
        "vFovDeg": 52,
    },
    {
        "file": "11-eternal-gardens-conservatory.png",
        "title": "The Eternal Gardens Conservatory & Skyline",
        "stratum": "S3 · Historical Enclaves & Street Deck",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [-176, 46, 86],
        "target": [-120, 68, 16],
        "vFovDeg": 56,
    },
    {
        "file": "12-gothic-cathedral-domplatz.png",
        "title": "Gothic Cathedral & Domplatz Parvis (Nitrate B&W)",
        "stratum": "S3 · Historical Enclaves & Street Deck",
        "mode": "Nitrate B&W",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 5,
        "pos": [62, 2.48, 152],
        "target": [112, 38, 148],
        "vFovDeg": 54,
    },
    {
        "file": "13-yoshiwara-night.png",
        "title": "Yoshiwara Entertainment Quarter (Metropolis Night)",
        "stratum": "S3 · Historical Enclaves & Street Deck",
        "mode": "Tinted 1927",
        "time": "Metropolis Night",
        "weather": "Clear",
        "pos": [98, 26, 126],
        "target": [136, 44, 82],
        "vFovDeg": 56,
    },
    {
        "file": "14-rotwang-house-gloom.png",
        "title": "Rotwang's Medieval House Against the Modern Canyon",
        "stratum": "S3 · Historical Enclaves & Street Deck",
        "mode": "Tinted 1927",
        "time": "Dusk",
        "weather": "Heavy Fog",
        "pos": [68, 6.5, -6],
        "target": [92, 22, -32],
        "vFovDeg": 58,
    },
    # Stratum II — Machine Halls & Lab
    {
        "file": "15-heart-machine-moloch.png",
        "title": "The Heart Machine Dynamo Axis (Subterranean Core)",
        "stratum": "S2 · Machine Halls & Lab",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [0, -43.5, -228],
        "target": [0, -33, -260],
        "vFovDeg": 60,
    },
    {
        "file": "16-machine-hall-gantry.png",
        "title": "M-Machine Hall Gantry & Moloch Furnace",
        "stratum": "S2 · Machine Halls & Lab",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [-64, -32, 32],
        "target": [-64, -38, -6],
        "vFovDeg": 62,
    },
    {
        "file": "17-rotwang-lab-glow.png",
        "title": "Rotwang's Subterranean Pentagram Laboratory",
        "stratum": "S2 · Machine Halls & Lab",
        "mode": "Tinted 1927",
        "time": "Metropolis Night",
        "weather": "Clear",
        "pos": [80, -30, -19],
        "target": [94, -28, -36],
        "vFovDeg": 60,
    },
    # Stratum I — Workers' City & Catacombs
    {
        "file": "18-workers-city-shift-change.png",
        "title": "Workers' City Plaza, Alarm Gong & Shift Change",
        "stratum": "S1 · Workers' City & Catacombs",
        "mode": "Nitrate B&W",
        "time": "High Noon",
        "weather": "Clear",
        "snapCamera": 7,
        "pos": [16, -95.82, 82],
        "target": [0, -88, 32],
        "vFovDeg": 56,
    },
    {
        "file": "19-catacombs-candlelight.png",
        "title": "The Catacombs Rock-Cut Vaults & Maria's Pulpit",
        "stratum": "S1 · Workers' City & Catacombs",
        "mode": "Tinted 1927",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [84, -121.5, -13],
        "target": [93, -121.0, -34],
        "vFovDeg": 62,
    },
    # Architectural & Studio Views
    {
        "file": "20-stratigraphy-cross-vista.png",
        "title": "5-Stratum Vertical Stratigraphy Diagnostic Vista",
        "stratum": "All Strata (S1–S5)",
        "mode": "Stratigraphy",
        "time": "High Noon",
        "weather": "Clear",
        "pos": [-115, 290, 210],
        "target": [0, 220, -160],
        "vFovDeg": 64,
    },
]


def save_data_url(data_url: str, out_path: pathlib.Path) -> int:
    prefix = "data:image/png;base64,"
    if not data_url.startswith(prefix):
        raise ValueError(f"Unexpected PNG data URL format for {out_path.name}")
    raw = base64.b64decode(data_url[len(prefix) :])
    out_path.write_bytes(raw)
    return len(raw)


def main() -> int:
    if not DIST_HTML.is_file():
        print(f"ERROR: Missing {DIST_HTML}. Run python3 tools/build_v4.py first.")
        return 1

    GALLERY_DIR.mkdir(parents=True, exist_ok=True)
    uri = DIST_HTML.resolve().as_uri()
    page_errors: list[str] = []
    console_errors: list[str] = []
    captured: list[dict] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
            ]
        )
        page = browser.new_page(viewport={"width": 1280, "height": 960})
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

        # Pause continuous rAF and step simulation deterministically so cars/trains/biplanes are mid-motion
        page.evaluate(
            """() => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                for (let i = 0; i < 45; i++) {
                    globalThis.METROPOLIS_SIM.update(1 / 30);
                }
            }"""
        )

        # Capture all 20 HUD-free 1280x960 3D stills directly from WebGL via capturePhoto(caption=false)
        for shot in SHOTS_3D:
            res = page.evaluate(
                """(s) => {
                    globalThis.worldAPI.setVisualMode(s.mode);
                    globalThis.worldAPI.setTimeOfDay(s.time);
                    globalThis.worldAPI.setWeather(s.weather);
                    if (typeof s.snapCamera === 'number') {
                        globalThis.worldAPI.snapCamera(s.snapCamera);
                    } else {
                        globalThis.worldAPI.setCameraPose(s.pos, s.target, s.vFovDeg);
                    }
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                    const gl = document.getElementById('greybox-canvas')?.getContext('webgl2');
                    if (gl) gl.finish();
                    const photo = globalThis.worldAPI.capturePhoto({ caption: false, download: false });
                    return {
                        dataUrl: photo.dataUrl,
                        width: photo.width,
                        height: photo.height,
                    };
                }""",
                shot,
            )
            out_path = GALLERY_DIR / shot["file"]
            nbytes = save_data_url(res["dataUrl"], out_path)
            captured.append(
                {
                    "file": shot["file"],
                    "width": res["width"],
                    "height": res["height"],
                    "bytes": nbytes,
                    "mode": shot["mode"],
                    "time": shot["time"],
                    "weather": shot["weather"],
                }
            )
            print(f"[gallery] {shot['file']} ({res['width']}x{res['height']}, {nbytes:,} B)")

        # Capture 21 & 22: Clean 2D Spatial Atlas blueprint plates (1280x960)
        page.evaluate(
            """() => {
                globalThis.worldAPI.snapCamera(0);
                globalThis.worldAPI.toggleAtlas('2d');
                globalThis.METROPOLIS_ATLAS.fitPlan();
            }"""
        )
        page.evaluate("() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))")
        shot21 = cdp.send("Page.captureScreenshot", {"format": "png"})
        p21 = GALLERY_DIR / "21-2d-spatial-atlas-overview.png"
        b21 = base64.b64decode(shot21["data"])
        p21.write_bytes(b21)
        captured.append({"file": p21.name, "width": 1280, "height": 960, "bytes": len(b21)})
        print(f"[gallery] {p21.name} (1280x960, {len(b21):,} B)")

        page.evaluate("() => globalThis.METROPOLIS_ATLAS.setView(0, 30, 1.85)")
        page.evaluate("() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))")
        shot22 = cdp.send("Page.captureScreenshot", {"format": "png"})
        p22 = GALLERY_DIR / "22-2d-spatial-atlas-canyon.png"
        b22 = base64.b64decode(shot22["data"])
        p22.write_bytes(b22)
        captured.append({"file": p22.name, "width": 1280, "height": 960, "bytes": len(b22)})
        print(f"[gallery] {p22.name} (1280x960, {len(b22):,} B)")

        browser.close()

    ok = len(page_errors) == 0 and len(console_errors) == 0 and len(captured) == 22
    summary = {
        "ok": ok,
        "count": len(captured),
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "outputDir": "screenshots/v4-gallery",
    }
    print(json.dumps(summary, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

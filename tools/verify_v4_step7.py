#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 Gate 7 Automated Verification

1. Confirms 0 page/console errors and verifies uncluttered default HUD
   (dev telemetry hidden by default, toggleable via F3 / H).
2. Tests Pause Menu (Esc), Architectural Dossiers (+ Visit Landmark teleport),
   Provenance Ledger, 2D Spatial Atlas (M), and 1.33:1 Photo Mode (P + PNG data URL).
3. Captures 1.33:1 (960x720) screenshots into screenshots/v4-ui/:
   - ui-default-hud.png
   - ui-dossier-modal.png
   - ui-atlas-shell.png
   - ui-photo-mode.png
4. Re-runs Gate 2–6 regression checks (S1 -> S5 lifts, car drive/exit, GC-01 framing).
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "index.html"
SHOT_DIR = ROOT / "docs" / "screenshots" / "v4-ui"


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

        # 1. Verify clean default HUD (telemetry hidden by default, player HUD visible)
        default_check = page.evaluate(
            """() => ({
                playerHudVisible: !document.getElementById('player-hud').hidden,
                telemetryHiddenByDefault: document.getElementById('telemetry-panel').hidden,
                legacyHudHidden: document.getElementById('greybox-hud').hidden,
                pauseHidden: document.getElementById('pause-modal').hidden,
                telemetry: globalThis.worldAPI.getTelemetry(),
            })"""
        )
        # Capture clean default player HUD on GC-01
        page.screenshot(path=str(SHOT_DIR / "ui-default-hud.png"))

        # Test F3 / H telemetry toggle
        page.keyboard.press("KeyH")
        page.wait_for_timeout(120)
        tel_shown = page.evaluate("() => !document.getElementById('telemetry-panel').hidden")
        page.keyboard.press("KeyH")
        page.wait_for_timeout(120)
        tel_hidden_again = page.evaluate("() => document.getElementById('telemetry-panel').hidden")

        # 2. Test Pause Menu (Esc)
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        pause_opened = page.evaluate("() => !document.getElementById('pause-modal').hidden")
        page.keyboard.press("Escape")
        page.wait_for_timeout(120)
        pause_closed = page.evaluate("() => document.getElementById('pause-modal').hidden")

        # 3. Test Architectural Dossiers Modal + screenshot + Visit Landmark
        page.evaluate("() => globalThis.METROPOLIS_UI.openDossiers('babel_tower')")
        page.wait_for_timeout(180)
        dossier_opened = page.evaluate("() => !document.getElementById('dossier-modal').hidden")
        page.screenshot(path=str(SHOT_DIR / "ui-dossier-modal.png"))

        page.click("#dos-visit-btn")
        page.wait_for_timeout(180)
        visited_babel = page.evaluate(
            """() => {
                const p = globalThis.worldAPI.getPlayerPose();
                return { y: p.y, dossierClosed: document.getElementById('dossier-modal').hidden };
            }"""
        )

        # 4. Test Provenance Ledger Modal
        page.evaluate("() => globalThis.METROPOLIS_UI.openLedger()")
        page.wait_for_timeout(150)
        ledger_opened = page.evaluate("() => !document.getElementById('ledger-modal').hidden")
        page.evaluate("() => globalThis.METROPOLIS_UI.closeAllModals()")

        # 5. Test 2D Spatial Atlas (M) in unified shell + screenshot
        page.evaluate("() => globalThis.worldAPI.snapCamera(0)")
        page.keyboard.press("KeyM")
        page.wait_for_timeout(200)
        atlas_opened = page.evaluate(
            "() => !document.getElementById('atlas-view').hidden && document.getElementById('greybox-view').hidden"
        )
        page.screenshot(path=str(SHOT_DIR / "ui-atlas-shell.png"))
        page.click("#btn-return-3d")
        page.wait_for_timeout(160)
        atlas_closed = page.evaluate("() => !document.getElementById('greybox-view').hidden")

        # 6. Test 1.33:1 Photo Mode (P) + PNG export + screenshot
        page.evaluate("() => globalThis.worldAPI.snapCamera(0)")
        page.keyboard.press("KeyP")
        page.wait_for_timeout(180)
        photo_state = page.evaluate(
            """() => {
                const res = globalThis.worldAPI.capturePhoto({ caption: true, download: false });
                return {
                    hudHiddenInPhoto: document.getElementById('player-hud').hidden,
                    photoBarVisible: !document.getElementById('photo-bar').hidden,
                    validPng: typeof res.dataUrl === 'string' && res.dataUrl.startsWith('data:image/png;base64,') && res.dataUrl.length > 5000,
                    filename: res.filename,
                    width: res.width,
                    height: res.height,
                };
            }"""
        )
        page.screenshot(path=str(SHOT_DIR / "ui-photo-mode.png"))
        page.keyboard.press("KeyP")
        page.wait_for_timeout(120)

        # 7. Gate 2–6 Regressions (S1 -> S5 lifts, car drive/exit, GC-01 framing)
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
        and default_check["playerHudVisible"]
        and default_check["telemetryHiddenByDefault"]
        and tel_shown
        and tel_hidden_again
        and pause_opened
        and pause_closed
        and dossier_opened
        and visited_babel["dossierClosed"]
        and abs(visited_babel["y"] - 340.0) < 0.1
        and ledger_opened
        and atlas_opened
        and atlas_closed
        and photo_state["hudHiddenInPhoto"]
        and photo_state["photoBarVisible"]
        and photo_state["validPng"]
        and lift_ok
        and car_ok
        and gc01_framed
    )

    report = {
        "ok": ok,
        "distBytes": DIST_HTML.stat().st_size,
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
        "defaultHud": {
            "playerHudVisible": default_check["playerHudVisible"],
            "telemetryHiddenByDefault": default_check["telemetryHiddenByDefault"],
            "telemetryToggleOk": tel_shown and tel_hidden_again,
            "totalDrawCalls": default_check["telemetry"]["totalDrawCalls"],
        },
        "uiFlows": {
            "pauseMenuOk": pause_opened and pause_closed,
            "dossierAndVisitOk": dossier_opened and visited_babel["dossierClosed"] and abs(visited_babel["y"] - 340.0) < 0.1,
            "ledgerOk": ledger_opened,
            "atlasShellOk": atlas_opened and atlas_closed,
            "photoModeOk": photo_state["hudHiddenInPhoto"] and photo_state["photoBarVisible"] and photo_state["validPng"],
            "photoFilename": photo_state["filename"],
        },
        "capturedScreenshots": [
            "docs/screenshots/v4-ui/ui-default-hud.png",
            "docs/screenshots/v4-ui/ui-dossier-modal.png",
            "docs/screenshots/v4-ui/ui-atlas-shell.png",
            "docs/screenshots/v4-ui/ui-photo-mode.png",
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

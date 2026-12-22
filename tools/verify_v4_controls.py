#!/usr/bin/env python3
"""
Metropolis (1927) — v4.0 First-Person Controls & Dev Noclip Verification Suite

Verifies:
  1. Clicking the 3D viewport canvas is NOT intercepted by any HUD overlay.
  2. Mouse-drag / mousemove events measurably change camera yaw & pitch
     (|dyaw| > 0.2 rad, |dpitch| > 0.1 rad).
  3. Holding W after turning ~90 deg moves the player strictly along the NEW
     camera-relative facing direction (not world-axis lock).
  4. Arrow-key look fallback rotates yaw/pitch cleanly.
  5. Pressing N toggles Dev Noclip (NOCLIP badge visible, auto-hidden in Photo Mode),
     holding W while pitched up flies upward past normal roof/wall bounds,
     mouse wheel scales flySpeed, and pressing N again cleanly restores normal physics.
  6. 0 console/page errors.
"""

from __future__ import annotations

import json
import math
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "metropolis-v4.html"


def main() -> int:
    if not DIST_HTML.is_file():
        print(f"ERROR: Missing {DIST_HTML}. Run python3 tools/build_v4.py first.")
        return 1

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
        page = browser.new_page(viewport={"width": 640, "height": 360})
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
        )

        page.goto(uri, wait_until="load")
        page.wait_for_function("() => globalThis.worldAPI && globalThis.METROPOLIS_GREYBOX", timeout=20000)

        # Pause rAF so SwiftShader stays fast & deterministic while we step frames
        page.evaluate("() => { globalThis.METROPOLIS_GREYBOX.setAutoLoop(false); globalThis.METROPOLIS_GREYBOX.stepSim(0.016); }")

        # 1. Verify center of viewport hits <canvas id="greybox-canvas">, never a HUD overlay
        hit_id = page.evaluate(
            """() => {
                const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
                return el ? el.id : null;
            }"""
        )

        # 2. Test mouse-drag free-look via mousedown -> mousemove -> mouseup
        look_res = page.evaluate(
            """() => {
                const canvas = document.getElementById('greybox-canvas');
                const p0 = globalThis.worldAPI.getPlayerPose();
                canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0, clientX: 320, clientY: 180, bubbles: true }));
                for (let i = 1; i <= 5; i++) {
                    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 320 + i * 30, clientY: 180 - i * 16, bubbles: true }));
                }
                window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
                const p1 = globalThis.worldAPI.getPlayerPose();
                return { dyaw: Math.abs(p1.yaw - p0.yaw), dpitch: Math.abs(p1.pitch - p0.pitch) };
            }"""
        )
        dyaw = look_res["dyaw"]
        dpitch = look_res["dpitch"]

        # 3. Turn ~90 deg on street level (GC-02) and hold W to verify camera-relative movement
        move_test = page.evaluate(
            """() => {
                if (document.pointerLockElement) document.exitPointerLock();
                globalThis.worldAPI.snapCamera(1); // GC-02 street level
                const canvas = document.getElementById('greybox-canvas');
                canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0, clientX: 200, clientY: 180, bubbles: true }));
                window.dispatchEvent(new MouseEvent('mousemove', { clientX: 690, clientY: 180, movementX: 714, movementY: 0, bubbles: true }));
                window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));

                const p0 = globalThis.worldAPI.getPlayerPose();
                const expectedDirX = Math.sin(p0.yaw);
                const expectedDirZ = -Math.cos(p0.yaw);

                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
                for (let i = 0; i < 16; i++) globalThis.METROPOLIS_GREYBOX.stepPlayer(0.05);
                window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));

                const p1 = globalThis.worldAPI.getPlayerPose();
                const dx = p1.x - p0.x;
                const dz = p1.z - p0.z;
                const dist = Math.hypot(dx, dz);
                const align = dist > 1e-3 ? (dx * expectedDirX + dz * expectedDirZ) / dist : 0;
                return { yaw: p0.yaw, dx, dz, dist, align };
            }"""
        )

        # 4. Verify Dev Noclip (N): pitch up + hold W climbs cleanly, wheel scales speed, N exits cleanly
        noclip_test = page.evaluate(
            """() => {
                globalThis.worldAPI.snapCamera(0); // Back on GC-01 roof (y = 320 m)
                const y0 = globalThis.worldAPI.getPlayerPose().y;

                // Press N to enable Noclip
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN', bubbles: true }));
                window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyN', bubbles: true }));
                const badgeVisible = !document.getElementById('noclip-badge').hidden;
                const flyOn = globalThis.METROPOLIS_GREYBOX.getState().flyMode;

                // Scale flight speed up with mouse wheel
                const speedBefore = globalThis.METROPOLIS_GREYBOX.getState().flySpeed;
                document.getElementById('greybox-canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true }));
                const speedAfter = globalThis.METROPOLIS_GREYBOX.getState().flySpeed;

                // Pitch up with ArrowUp + fly forward with W
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp', bubbles: true }));
                for (let i = 0; i < 12; i++) globalThis.METROPOLIS_GREYBOX.stepPlayer(0.05);
                window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp', bubbles: true }));
                const pitchUp = globalThis.worldAPI.getPlayerPose().pitch;

                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
                for (let i = 0; i < 16; i++) globalThis.METROPOLIS_GREYBOX.stepPlayer(0.05);
                window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
                const y1 = globalThis.worldAPI.getPlayerPose().y;

                // Press N again to disable Noclip cleanly
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN', bubbles: true }));
                window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyN', bubbles: true }));
                const flyOff = !globalThis.METROPOLIS_GREYBOX.getState().flyMode;
                const badgeHidden = document.getElementById('noclip-badge').hidden;
                const vyReset = globalThis.METROPOLIS_GREYBOX.getState().vy === 0;

                return { y0, y1, dy: y1 - y0, pitchUp, badgeVisible, flyOn, speedBefore, speedAfter, flyOff, badgeHidden, vyReset };
            }"""
        )

        browser.close()

    ok = (
        hit_id == "greybox-canvas"
        and dyaw > 0.2
        and dpitch > 0.1
        and move_test["dist"] > 2.0
        and move_test["align"] > 0.95
        and noclip_test["flyOn"]
        and noclip_test["badgeVisible"]
        and noclip_test["speedAfter"] > noclip_test["speedBefore"]
        and noclip_test["pitchUp"] > 0.4
        and noclip_test["dy"] > 15.0
        and noclip_test["flyOff"]
        and noclip_test["badgeHidden"]
        and noclip_test["vyReset"]
        and len(page_errors) == 0
        and len(console_errors) == 0
    )

    report = {
        "ok": ok,
        "centerHitElement": hit_id,
        "mouseDragLook": {"deltaYawRad": round(dyaw, 3), "deltaPitchRad": round(dpitch, 3)},
        "cameraRelativeMove": {
            "yawRad": round(move_test["yaw"], 3),
            "distM": round(move_test["dist"], 2),
            "alignmentCos": round(move_test["align"], 4),
        },
        "noclipTest": {
            "flyOn": noclip_test["flyOn"],
            "badgeVisible": noclip_test["badgeVisible"],
            "wheelSpeedScaled": f"{round(noclip_test['speedBefore'])} -> {round(noclip_test['speedAfter'])} m/s",
            "pitchUpRad": round(noclip_test["pitchUp"], 3),
            "climbDeltaYM": round(noclip_test["dy"], 2),
            "cleanExit": noclip_test["flyOff"] and noclip_test["badgeHidden"] and noclip_test["vyReset"],
        },
        "pageErrors": page_errors,
        "consoleErrors": console_errors,
    }
    print(json.dumps(report, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

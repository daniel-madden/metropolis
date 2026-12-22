#!/usr/bin/env python3
"""
Gate 3: UI & Input Fuzz Test (tools/test_ui_fuzz.py)

Fires 200 randomized key/UI combinations (1-8, G, T, R, V, [, ], M, P, N, E, Esc)
plus viewport resizes (1920x1080, 1280x960, 800x600).
Verifies:
  - 0 uncaught page/console exceptions.
  - Canvas remains clickable (no HUD overlay eating pointer events).
  - Camera/player state and simulation transforms never produce NaN.
"""

from __future__ import annotations

import json
import pathlib
import random
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"

FUZZ_KEYS = [
    "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8",
    "KeyG", "KeyT", "KeyR", "KeyV", "BracketLeft", "BracketRight",
    "KeyM", "KeyP", "KeyN", "KeyE", "Escape",
]
VIEWPORTS = [(1920, 1080), (1280, 960), (800, 600)]


def main() -> int:
    if not INDEX_HTML.is_file():
        print(f"ERROR: Missing {INDEX_HTML}")
        return 1

    rng = random.Random(19270110)
    seq = [rng.choice(FUZZ_KEYS) for _ in range(200)]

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

        page.evaluate("() => globalThis.METROPOLIS_GREYBOX.setAutoLoop(false)")

        # Fire 200 randomized keys in batches interleaved with viewport resizes
        chunk = 50
        for idx in range(0, len(seq), chunk):
            batch = seq[idx : idx + chunk]
            vw, vh = VIEWPORTS[(idx // chunk) % len(VIEWPORTS)]
            page.set_viewport_size({"width": vw, "height": vh})
            page.evaluate(
                """(codes) => {
                    for (let i = 0; i < codes.length; i++) {
                        const code = codes[i];
                        window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
                        if (i % 5 === 0) globalThis.METROPOLIS_GREYBOX.stepPlayer(0.05);
                        window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true, cancelable: true }));
                    }
                    window.dispatchEvent(new Event('resize'));
                }""",
                batch,
            )

        # Return cleanly to 3D mode (close any open modals / Photo Mode / Atlas) and verify state
        audit = page.evaluate(
            """() => {
                // Close any open modal / photo mode / atlas
                for (let i = 0; i < 4; i++) {
                    const modalOpen = Array.from(document.querySelectorAll('.modal')).some((m) => !m.hidden);
                    const photoOpen = !document.getElementById('photo-bar')?.hidden;
                    if (modalOpen || photoOpen) {
                        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
                        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Escape', bubbles: true }));
                    }
                }
                if (globalThis.METROPOLIS_GREYBOX.getState().viewMode !== '3d') {
                    globalThis.worldAPI.toggleAtlas('3d');
                }
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);

                const pose = globalThis.worldAPI.getPlayerPose();
                const sim = globalThis.METROPOLIS_SIM.getStats();
                const hitEl = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
                const poseFinite =
                    Number.isFinite(pose.x) &&
                    Number.isFinite(pose.y) &&
                    Number.isFinite(pose.z) &&
                    Number.isFinite(pose.yaw) &&
                    Number.isFinite(pose.pitch);
                return {
                    poseFinite,
                    simHasNaN: Boolean(sim.hasNaN),
                    centerHitId: hitEl ? hitEl.id : null,
                    viewMode: globalThis.METROPOLIS_GREYBOX.getState().viewMode,
                };
            }"""
        )

        browser.close()

    ok = (
        audit["poseFinite"]
        and not audit["simHasNaN"]
        and audit["centerHitId"] == "greybox-canvas"
        and len(page_errors) == 0
        and len(console_errors) == 0
    )

    print(
        json.dumps(
            {
                "gate": "ui_fuzz",
                "ok": ok,
                "fuzzInputs": len(seq),
                "resizesTested": VIEWPORTS,
                "audit": audit,
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
            },
            indent=2,
        )
    )
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

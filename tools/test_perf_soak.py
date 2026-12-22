#!/usr/bin/env python3
"""
Gate 4: 20-Second Performance & Memory Soak Test (tools/test_perf_soak.py)

Runs a 20-second automated soak cycling Time of Day, Weather (Rain/Snow),
and camera POVs. Logs avg/p95/max frame time and JS heap delta.
Fails if any frame stalls > 250 ms or JS heap grows unbounded (> 48 MB).
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"

SOAK_SECONDS = 20.0
MAX_STALL_MS = 250.0
MAX_HEAP_DELTA_MB = 48.0


def main() -> int:
    if not INDEX_HTML.is_file():
        print(f"ERROR: Missing {INDEX_HTML}")
        return 1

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
                "--enable-precise-memory-info",
            ],
        )
        # 480x360 keeps SwiftShader software WebGL responsive while exercising full 32,800-instance JS+GL pipeline
        page = browser.new_page(viewport={"width": 480, "height": 360})
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        page.goto(INDEX_HTML.resolve().as_uri(), wait_until="load")
        page.wait_for_function("() => globalThis.worldAPI && globalThis.METROPOLIS_GREYBOX", timeout=20000)

        res = page.evaluate(
            """async (durationSec) => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                // Warm up 2 frames so shader compilation doesn't count as a soak stall
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);

                const times = ["High Noon", "Dawn", "Dusk", "Metropolis Night"];
                const weathers = ["Clear", "Overcast", "Rain", "Snow"];
                const getHeap = () => (performance.memory ? performance.memory.usedJSHeapSize : 0);
                const heapStart = getHeap();
                const frameTimes = [];
                const tStart = performance.now();
                let step = 0;

                while ((performance.now() - tStart) < durationSec * 1000) {
                    if (step % 25 === 0) {
                        globalThis.worldAPI.setTimeOfDay(times[(step / 25) % times.length]);
                        globalThis.worldAPI.setWeather(weathers[(step / 25) % weathers.length]);
                        globalThis.worldAPI.snapCamera((step / 25) % 8);
                    }
                    const f0 = performance.now();
                    globalThis.METROPOLIS_GREYBOX.stepPlayer(0.016);
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                    const f1 = performance.now();
                    frameTimes.push(f1 - f0);
                    step++;
                    await new Promise((r) => setTimeout(r, 0));
                }

                const heapEnd = getHeap();
                frameTimes.sort((a, b) => a - b);
                const avg = frameTimes.reduce((a, b) => a + b, 0) / Math.max(frameTimes.length, 1);
                const p95 = frameTimes[Math.min(frameTimes.length - 1, Math.floor(frameTimes.length * 0.95))] || 0;
                const max = frameTimes[frameTimes.length - 1] || 0;
                return {
                    frames: frameTimes.length,
                    elapsedSec: Number(((performance.now() - tStart) / 1000).toFixed(2)),
                    avgMs: Number(avg.toFixed(2)),
                    p95Ms: Number(p95.toFixed(2)),
                    maxMs: Number(max.toFixed(2)),
                    heapStartMB: Number((heapStart / (1024 * 1024)).toFixed(2)),
                    heapEndMB: Number((heapEnd / (1024 * 1024)).toFixed(2)),
                    heapDeltaMB: Number(((heapEnd - heapStart) / (1024 * 1024)).toFixed(2)),
                };
            }""",
            SOAK_SECONDS,
        )

        browser.close()

    perf_ok = (
        res["frames"] > 10
        and res["maxMs"] <= MAX_STALL_MS
        and res["heapDeltaMB"] <= MAX_HEAP_DELTA_MB
    )
    ok = perf_ok and len(page_errors) == 0 and len(console_errors) == 0

    print(
        json.dumps(
            {
                "gate": "perf_soak",
                "ok": ok,
                "thresholds": {"maxStallMs": MAX_STALL_MS, "maxHeapDeltaMB": MAX_HEAP_DELTA_MB},
                "metrics": res,
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
            },
            indent=2,
        )
    )
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

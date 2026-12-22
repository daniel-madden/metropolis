#!/usr/bin/env python3
"""
Gate 1: Bundle Integrity & WebGL Context Recovery (tools/test_bundle_integrity.py)

Verifies:
  - Root index.html exists and is < 500 KB (512,000 bytes).
  - Loads with ALL external network requests blocked (0 network errors, 0 console/page errors).
  - Survives WEBGL_lose_context -> restoreContext cleanly without crashing.
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"
MAX_BUNDLE_BYTES = 500 * 1024  # 500 KB


def main() -> int:
    if not INDEX_HTML.is_file():
        print(f"ERROR: Missing {INDEX_HTML}")
        return 1

    size_bytes = INDEX_HTML.stat().st_size
    blocked_requests: list[str] = []
    failed_requests: list[str] = []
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
        page = browser.new_page(viewport={"width": 640, "height": 480})

        def route_handler(route):
            url = route.request.url
            if url.startswith(("file://", "data:", "blob:")):
                route.continue_()
            else:
                blocked_requests.append(url)
                route.abort("blockedbyclient")

        page.route("**/*", route_handler)
        page.on("requestfailed", lambda req: failed_requests.append(req.url))
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        page.goto(INDEX_HTML.resolve().as_uri(), wait_until="load")
        page.wait_for_function("() => globalThis.worldAPI && globalThis.METROPOLIS_GREYBOX", timeout=20000)

        ctx_res = page.evaluate(
            """async () => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                const canvas = document.getElementById('greybox-canvas');
                const gl = canvas ? canvas.getContext('webgl2') : null;
                if (!gl) return { hasGL: false, lost: false, restored: false };
                const ext = gl.getExtension('WEBGL_lose_context');
                if (!ext) return { hasGL: true, extAvailable: false, lost: false, restored: true };

                let sawLost = false;
                let sawRestored = false;
                canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sawLost = true; }, { once: true });
                canvas.addEventListener('webglcontextrestored', () => { sawRestored = true; }, { once: true });

                ext.loseContext();
                await new Promise((r) => setTimeout(r, 80));
                const isLostAfterLose = gl.isContextLost();
                ext.restoreContext();
                await new Promise((r) => setTimeout(r, 120));
                const isLostAfterRestore = gl.isContextLost();

                // Verify rendering/stepping after context restore does not throw
                let postRestoreThrow = null;
                try {
                    globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                } catch (err) {
                    postRestoreThrow = String(err);
                }
                return {
                    hasGL: true,
                    extAvailable: true,
                    sawLost,
                    sawRestored,
                    isLostAfterLose,
                    isLostAfterRestore,
                    postRestoreThrow,
                };
            }"""
        )

        browser.close()

    size_ok = size_bytes < MAX_BUNDLE_BYTES
    net_ok = len(blocked_requests) == 0 and len(failed_requests) == 0
    ctx_ok = (
        ctx_res.get("hasGL", False)
        and not ctx_res.get("isLostAfterRestore", True)
        and ctx_res.get("postRestoreThrow") is None
    )
    ok = size_ok and net_ok and ctx_ok and len(page_errors) == 0 and len(console_errors) == 0

    print(
        json.dumps(
            {
                "gate": "bundle_integrity",
                "ok": ok,
                "bundleBytes": size_bytes,
                "bundleKB": round(size_bytes / 1024, 1),
                "limitKB": 500,
                "blockedNetworkRequests": blocked_requests,
                "failedNetworkRequests": failed_requests,
                "contextRecovery": ctx_res,
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
            },
            indent=2,
        )
    )
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

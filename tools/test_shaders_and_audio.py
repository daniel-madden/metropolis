#!/usr/bin/env python3
"""
Gate 2: WebGL Shader Compilation & Procedural Audio Audit (tools/test_shaders_and_audio.py)

Verifies:
  - Hooks WebGL2 compileShader & linkProgram BEFORE page scripts run; fails on ANY
    GLSL compilation/link error or non-empty info log warning.
  - Simulates a real user click to unlock Web Audio and verifies procedural audio
    initializes and steps with 0 exceptions.
"""

from __future__ import annotations

import json
import pathlib
import sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"

GL_HOOK_SCRIPT = """
(() => {
  const report = { shadersCompiled: 0, programsLinked: 0, shaderErrors: [], programErrors: [], warnings: [] };
  globalThis.__GL_AUDIT__ = report;
  const proto = WebGL2RenderingContext && WebGL2RenderingContext.prototype;
  if (!proto) return;

  const origCompile = proto.compileShader;
  proto.compileShader = function(shader) {
    origCompile.call(this, shader);
    report.shadersCompiled++;
    const ok = this.getShaderParameter(shader, this.COMPILE_STATUS);
    const log = (this.getShaderInfoLog(shader) || '').trim();
    if (!ok) {
      report.shaderErrors.push(log || 'Shader compile failed');
    } else if (log.length > 0) {
      report.warnings.push('Shader warning: ' + log);
    }
  };

  const origLink = proto.linkProgram;
  proto.linkProgram = function(prog) {
    origLink.call(this, prog);
    report.programsLinked++;
    const ok = this.getProgramParameter(prog, this.LINK_STATUS);
    const log = (this.getProgramInfoLog(prog) || '').trim();
    if (!ok) {
      report.programErrors.push(log || 'Program link failed');
    } else if (log.length > 0) {
      report.warnings.push('Program warning: ' + log);
    }
  };
})();
"""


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
                "--autoplay-policy=no-user-gesture-required",
            ],
        )
        page = browser.new_page(viewport={"width": 640, "height": 480})
        page.add_init_script(GL_HOOK_SCRIPT)
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

        page.goto(INDEX_HTML.resolve().as_uri(), wait_until="load")
        page.wait_for_function("() => globalThis.worldAPI && globalThis.METROPOLIS_GREYBOX", timeout=20000)

        # Trigger user gesture click on document (unlocks Web Audio without stalling headless pointer lock)
        page.evaluate("() => window.dispatchEvent(new MouseEvent('click', { bubbles: true }))")

        res = page.evaluate(
            """() => {
                globalThis.METROPOLIS_GREYBOX.setAutoLoop(false);
                globalThis.METROPOLIS_GREYBOX.stepSim(0.016);
                let audioErr = null;
                let audioStatus = null;
                try {
                    if (globalThis.METROPOLIS_AUDIO) {
                        globalThis.METROPOLIS_AUDIO.unlock?.();
                        globalThis.METROPOLIS_AUDIO.update?.(0, 0, 0, 0.016);
                        audioStatus = {
                            present: true,
                            muted: Boolean(globalThis.METROPOLIS_AUDIO.isMuted?.()),
                        };
                    } else {
                        audioStatus = { present: false };
                    }
                } catch (e) {
                    audioErr = String(e);
                }
                return {
                    glAudit: globalThis.__GL_AUDIT__,
                    audioStatus,
                    audioErr,
                };
            }"""
        )

        browser.close()

    gl_audit = res["glAudit"]
    gl_ok = (
        gl_audit["shadersCompiled"] >= 8
        and gl_audit["programsLinked"] >= 4
        and len(gl_audit["shaderErrors"]) == 0
        and len(gl_audit["programErrors"]) == 0
        and len(gl_audit["warnings"]) == 0
    )
    audio_ok = res["audioStatus"].get("present", False) and res["audioErr"] is None
    ok = gl_ok and audio_ok and len(page_errors) == 0 and len(console_errors) == 0

    print(
        json.dumps(
            {
                "gate": "shaders_and_audio",
                "ok": ok,
                "glAudit": gl_audit,
                "audio": res["audioStatus"],
                "audioError": res["audioErr"],
                "pageErrors": page_errors,
                "consoleErrors": console_errors,
            },
            indent=2,
        )
    )
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""
Metropolis (1927) — Master Automated Test Runner (tools/run_all_tests.py)

Runs the 5 core zero-footprint test gates sequentially:
  1. tools/test_bundle_integrity.py
  2. tools/test_shaders_and_audio.py
  3. tools/test_ui_fuzz.py
  4. tools/test_perf_soak.py
  5. tools/test_visual_diff.py

Pass --full to also run tools/verify_v4_controls.py and tools/swarm_qa.py (if present).
Returns exit code 0 on full pass, 1 if any gate fails.
"""

from __future__ import annotations

import argparse
import pathlib
import subprocess
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent

CORE_GATES = [
    ("Bundle Integrity & Context Recovery", "tools/test_bundle_integrity.py"),
    ("Shaders & Procedural Audio",          "tools/test_shaders_and_audio.py"),
    ("UI & Input Fuzz (200x + Resizes)",    "tools/test_ui_fuzz.py"),
    ("Performance & Heap Soak (20s)",       "tools/test_perf_soak.py"),
    ("Visual Regression Diff (Nitrate B&W)","tools/test_visual_diff.py"),
]

FULL_EXTRA_GATES = [
    ("FPS Controls & Dev Noclip",           "tools/verify_v4_controls.py"),
    ("Swarm QA Suite",                      "tools/swarm_qa.py"),
]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--full", action="store_true", help="Also run extended controls & swarm_qa suites")
    args = parser.parse_args()

    gates = list(CORE_GATES)
    if args.full:
        for name, rel in FULL_EXTRA_GATES:
            if (ROOT / rel).is_file():
                gates.append((name, rel))

    rows: list[tuple[str, str, float, bool]] = []
    overall_ok = True
    t0_all = time.perf_counter()

    for label, rel in gates:
        script = ROOT / rel
        t0 = time.perf_counter()
        proc = subprocess.run([sys.executable, str(script)], cwd=str(ROOT), capture_output=True, text=True)
        dt = time.perf_counter() - t0
        passed = proc.returncode == 0
        if not passed:
            overall_ok = False
        rows.append((label, rel, dt, passed))
        status = "PASS" if passed else "FAIL"
        print(f"[{status}] {label} ({dt:.2f}s)", flush=True)
        if not passed:
            if proc.stdout.strip():
                print(proc.stdout.strip())
            if proc.stderr.strip():
                print(proc.stderr.strip(), file=sys.stderr)

    total_dt = time.perf_counter() - t0_all
    print("\n" + "=" * 76)
    print(f"{'TEST GATE':<42} {'STATUS':<8} {'TIME':>8}  SCRIPT")
    print("-" * 76)
    for label, rel, dt, passed in rows:
        print(f"{label:<42} {'PASS' if passed else 'FAIL':<8} {dt:>7.2f}s  {rel}")
    print("-" * 76)
    passed_cnt = sum(1 for r in rows if r[3])
    print(f"TOTAL: {passed_cnt}/{len(rows)} PASSED in {total_dt:.2f}s -> {'ALL GREEN' if overall_ok else 'FAILED'}")
    print("=" * 76)

    return 0 if overall_ok else 1


if __name__ == "__main__":
    sys.exit(main())

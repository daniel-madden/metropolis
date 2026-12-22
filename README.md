# METROPOLIS (1927)

An offline, zero-dependency WebGL 2 architectural reconstruction of Fritz Lang's *Metropolis (1927)* compiled into a single playable HTML file.

![Grand Canyon & New Tower of Babel — Nitrate B&W](docs/screenshots/v4/01-grand-canyon-babel-day.png)

**[Play (`index.html`)](index.html)** · **[Changelog](docs/CHANGELOG.md)** · **[Reconstruction Standard](docs/RECONSTRUCTION.md)** · **[Archive (`archive/`)](archive/README.md)**

---

## The City

- **Six Stacked Vertical Strata (`S0`–`S5`):** Continuous metric traversal (`1 unit = 1 m`) via **`LIFT A–D`** from **`S0` Catacombs & Maria's Chapel (`-135 m`)**, **`S1` Workers' City Crypt (`-95 m`)**, and **`S2` Machine Halls (`-40 m`, Moloch Heart Machine & 10-Hour Decimal Clock)** up to **`S3`/`S4`** and Kettelhut's broad-shouldered **New Tower of Babel (`+525 m`, ~2.5:1 ziggurat)** with 5 exposed exterior elevator batteries.
- **Carved 2D Polar Masterplan & Zero-Moat `S3` Deck:** Explicit polar districts carved cleanly out of the Florence-style radial skyline (`0` overlaps, `0 VOID_FALL`): **Club of the Sons Stadium & Eternal Gardens** (North `S4` `+45 m`), **Old Quarter, Gothic Cathedral & Rotwang's House** (West), **Yoshiwara Pleasure District** (East), and the **Grand Canyon Spine** (South), linked by 3 concentric ring roads (`220 / 520 / 880 m`).
- **1927 Silent-Film Presentation & Live Weather:** Launches in high-contrast silver-gelatin **`Nitrate B&W`** (with `Kettelhut Ink`, `Stratigraphy`, and `Tinted 1927` selectable live), featuring a 100% procedural sky dome with rolling FBM clouds, visible Sun corona and phased Moon disc, analytic Babel sundial shadows, live **`Clear` / `Overcast` / `Rain` / `Snow`** weather (`R`, culled underground), volumetric searchlights, procedural Web Audio, and `1.33:1` Academy Photo Mode.

---

## Gallery

| 2D Polar Masterplan Atlas (`M`) | Night Skyline & Sweeping Searchlights |
| :---: | :---: |
| ![2D Masterplan Atlas](docs/screenshots/v4-masterplan/01-atlas-masterplan.png) | ![Night Skyline](docs/screenshots/v4/02-night-skyline-searchlights.png) |

| Old Quarter · Gothic Cathedral & Rotwang's House | Club of the Sons · Oval Stadium (`S4` `+45 m`) |
| :---: | :---: |
| ![Old Quarter Cathedral](docs/screenshots/v4-masterplan/02-old-quarter-cathedral-rotwang.png) | ![Club of the Sons Stadium](docs/screenshots/v4-masterplan/03-club-of-the-sons-stadium.png) |

| `S2` Machine Halls & 10-Hour Decimal Clock | `S0` Catacombs & Maria's Candlelit Chapel |
| :---: | :---: |
| ![S2 10-Hour Clock](docs/screenshots/v4-masterplan/04-s2-heart-machine-10hr-clock.png) | ![S0 Catacombs Chapel](docs/screenshots/v4-masterplan/05-s0-catacombs-marias-chapel.png) |

---

## Quick Start & Controls

Download and open [`index.html`](index.html) directly in any modern desktop browser with WebGL 2 enabled—no server, build step, or internet connection required.

| Key | Action |
| --- | --- |
| `WASD` / Mouse | Move / drive · Click for Pointer Lock (or left-drag / `Arrows` to look; `Shift` `2.2×` sprint, `Space` jump) |
| `N` | Toggle **Dev Noclip / Free-Fly** (`W`/`S` 3D look-vector flight, `Space`/`C` vertical, `Shift` `4×` boost, mouse wheel speed `10–250 m/s`) |
| `E` / `Q` | Enter/exit 1920s motorcars, board trains, or ride **`LIFT A–D`** express shafts (`S0`–`S5`) |
| `1` – `8` | Snap to calibrated `1.33:1` Golden Cameras (`GC-01` – `GC-08`) |
| `G` / `T` / `R` | Cycle Visual Mode · Time of Day · Live Weather (`Clear`, `Overcast`, `Rain`, `Snow` · `U` Audio) |
| `M` / `P` | Toggle Live 2D Masterplan Atlas · `1.33:1` Academy Photo Mode (HUD-free PNG export) |

---

## Technical Architecture

- **WebGL 2 Instanced Renderer:** Renders `20,101` architectural, district, and simulation instances in **5** static base / **8** total GPU draw calls using zero-GC pre-allocated typed arrays, procedural sky/cloud/celestial shaders, analytic Babel shadows, and continuous `S0`–`S5` floor/wall collision.
- **Single-File Build Pipeline:** Modular department sources under `src/` (driven by `src/world-contract.js`) compile via zero-dependency `python3 tools/build_v4.py` directly into root [`index.html`](index.html) (~429 KB).
- **Unified 5-Gate Test Suite:** Zero-footprint Playwright runner (`python3 tools/run_all_tests.py`) verifies offline bundle integrity & WebGL context recovery, GLSL shader logs & procedural audio, 200-input UI/resize fuzzing, 20-second performance/heap soak, and Pillow/NumPy `Nitrate B&W` visual regression diffs (`tools/baselines/`).

---

## Repository Structure

- [`index.html`](index.html) — Canonical `v4.0` single-file offline build (~429 KB).
- [`src/`](src/) — Modular `v4.0` engine, Babel, carved districts (`districts.js`), streetscape, look-dev, simulation, audio, and UI modules.
- [`tools/`](tools/) — Zero-dependency `build_v4.py` compiler, 5-gate test runner (`run_all_tests.py`), and `baselines/`.
- [`docs/`](docs/) — Reconstruction standard, contributor rules, `CHANGELOG.md`, and curated `v4` screenshots (`docs/screenshots/`).
- [`archive/`](archive/README.md) — Preserved read-only `v3.3` donor milestones (`archive/v3.3/`), historical `releases/` (`v0.1.0`–`v3.2`), and `world/` baseline.

---

## Tribute & License

An independent, non-commercial open-source tribute honoring *Metropolis* (1927), directed by **Fritz Lang**, written by **Thea von Harbou**, and designed by **Erich Kettelhut**, **Otto Hunte**, and **Karl Vollbrecht**. Released under the [Apache-2.0 License](LICENSE).

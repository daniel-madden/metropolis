# METROPOLIS (1927)

An offline, zero-dependency WebGL 2 architectural reconstruction of Fritz Lang's *Metropolis (1927)* compiled into a single playable HTML file.

![Grand Canyon & New Tower of Babel — Nitrate B&W](screenshots/v4/01-grand-canyon-babel-day.png)

**[Play (`index.html`)](index.html)** · **[Changelog](CHANGELOG.md)** · **[Reconstruction Standard](RECONSTRUCTION.md)** · **[Archive (`archive/`)](archive/README.md)**

---

## The City

- **Five Walkable Vertical Strata (`S1`–`S5`):** Continuous metric traversal (`1 unit = 1 m`) from the subterranean Workers' City crypt & Catacombs (`-132 m`) and Heart Machine Halls (`-48 m`), up through the Grand Boulevard & historical enclaves (`0 m`) and Hochbahn skybridges, to Kettelhut's 5-fold pentagonal **New Tower of Babel (`+632 m`)** with 5 exposed exterior elevator batteries and Joh Fredersen's upper panoptic window band.
- **Polar-Wedge Radial Megalopolis:** 34 canonical Ring 1 Hero Core parcels fused with 220 Florence-style polar-wedge perimeter blocks (`3,542` zero-lot-line party-wall lots with internal *cortile* light-wells, `0` road intersections) and 1,128 outer horizon blocks climbing gently toward Babel, plus tactile `S3` civil streetscapes and hard physical colliders.
- **1927 Silent-Film Presentation & Live Weather:** Launches in high-contrast silver-gelatin **`Nitrate B&W`** (with `Kettelhut Ink`, `Stratigraphy`, and `Tinted 1927` selectable live), featuring a 100% procedural sky dome with rolling FBM clouds, visible Sun corona and phased Moon disc, analytic Babel sundial shadows, live **`Clear` / `Overcast` / `Rain` / `Snow`** weather (`R`, culled underground in `S1`/`S2`), volumetric searchlights, procedural Web Audio, and `1.33:1` Academy Photo Mode.

---

## Gallery

| Night Skyline & Sweeping Searchlights | Phased Moon, Clouds & Babel Crown |
| :---: | :---: |
| ![Night Skyline](screenshots/v4/02-night-skyline-searchlights.png) | ![Night Moon Phase](screenshots/v4-weather/03-night-moon-phase.png) |

| `S3` Night Rain & Wet-Asphalt Reflections | Kettelhut's 5-Fold Babel & Exterior Lifts |
| :---: | :---: |
| ![Street Rain Night](screenshots/v4-weather/04-street-rain-night.png) | ![Babel Architectural Audit](screenshots/v4/babel-detail-audit.png) |

---

## Quick Start & Controls

Download and open [`index.html`](index.html) directly in any modern desktop browser with WebGL 2 enabled—no server, build step, or internet connection required.

| Key | Action |
| --- | --- |
| `WASD` / Mouse | Move / drive · Click for Pointer Lock (or left-drag / `Arrows` to look; `Shift` `2.2×` sprint, `Space` jump) |
| `N` | Toggle **Dev Noclip / Free-Fly** (`W`/`S` 3D look-vector flight, `Space`/`C` vertical, `Shift` `4×` boost, mouse wheel speed `10–250 m/s`) |
| `E` / `Q` | Enter/exit 1920s motorcars, board trains, or ride express lifts up/down (`S1`–`S5`) |
| `1` – `8` | Snap to calibrated `1.33:1` Golden Cameras (`GC-01` – `GC-08`) |
| `G` / `T` / `R` | Cycle Visual Mode · Time of Day · Live Weather (`Clear`, `Overcast`, `Rain`, `Snow` · `U` Audio) |
| `M` / `P` | Toggle Live 2D Spatial Atlas · `1.33:1` Academy Photo Mode (HUD-free PNG export) |

---

## Technical Architecture

- **WebGL 2 Instanced Renderer:** Renders `32,800` architectural and simulation instances in **5** static base / **8** total GPU draw calls using zero-GC pre-allocated typed arrays, procedural sky/cloud/celestial shaders, analytic Babel shadows, and exact polar-wedge colliders.
- **Single-File Build Pipeline:** Modular department sources under `src/` (driven by a pure-data `src/world-contract.js` single source of truth) compile via zero-dependency `python3 tools/build_v4.py` into a single ~397 KB offline deliverable (`dist/metropolis-v4.html` → `index.html`).
- **Unified 5-Gate Test Suite:** Zero-footprint Playwright runner (`python3 tools/run_all_tests.py`) verifies offline bundle integrity & WebGL context recovery, GLSL shader logs & procedural audio, 200-input UI/resize fuzzing, 20-second performance/heap soak, and Pillow/NumPy `Nitrate B&W` visual regression diffs (`tools/baselines/`).

---

## Repository Structure

- [`index.html`](index.html) — Canonical `v4.0` single-file offline build (~397 KB, identical to `dist/metropolis-v4.html`).
- [`src/`](src/) — Modular `v4.0` engine, architecture, streetscape, look-dev, simulation, audio, and UI modules.
- [`tools/`](tools/) — Zero-dependency `build_v4.py` compiler, 5-gate test runner (`run_all_tests.py`), and `baselines/`.
- [`screenshots/v4/`](screenshots/v4/) — Curated `1280×960` (`1.33:1`) `Nitrate B&W` release stills.
- [`archive/`](archive/README.md) — Preserved read-only `v3.3` donor milestones (`archive/v3.3/`, with earlier `v0.1.0`–`v3.2` snapshots in [`releases/`](releases/README.md)).

---

## Tribute & License

An independent, non-commercial open-source tribute honoring *Metropolis* (1927), directed by **Fritz Lang**, written by **Thea von Harbou**, and designed by **Erich Kettelhut**, **Otto Hunte**, and **Karl Vollbrecht**. Released under the [Apache-2.0 License](LICENSE).

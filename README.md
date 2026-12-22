# METROPOLIS (1927)

**An imagined city. A century-old film. One HTML file.**

> **A historically grounded, spatially faithful, film-derived reconstruction of the city of Metropolis as depicted on screen and in surviving production art.**

An independent, offline, zero-dependency 3D reconstruction of Fritz Lang's 1927 film—each playable build lives inside a single self-contained HTML file with procedural WebGL rendering and Web Audio.

**[Binding Reconstruction Standard](RECONSTRUCTION.md)** · **[Evolution Story & Screenshots](docs/EVOLUTION.md)** · **[Active Candidates & Merge Plan](candidates/README.md)** · **[Full Archive by AI](releases/README.md)** · **[Contributor Rules](AGENTS.md)**

---

## v4.0 Clean-Sheet Studio Rebuild (Active Pipeline)

**Playable Single-File Deliverable:** [`dist/metropolis-v4.html`](dist/metropolis-v4.html) *(323 KB · offline, zero dependencies · compiled from modular `src/` via `python3 tools/build_v4.py`)*

Built cleanly from the ground up through a gated **2D → 2.5D → 3D** production pipeline, unifying the monumental scale and Tower of Babel presence of `codex-v3.3` with the 5-stratum discipline, visual modes, and Criterion-style UI/dossiers of `antigravity-v3.3` (both v3.3 donors remain untouched under `candidates/`):

| `GC-01` Grand Canyon · Day (`Tinted 1927`) | `GC-01` Grand Canyon · Metropolis Night | `GC-03` Babel `+340 m` Star Deck · Night |
| :---: | :---: | :---: |
| ![v4 GC-01 Day](screenshots/v4-final/GC-01-day-final.png) | ![v4 GC-01 Night](screenshots/v4-final/GC-01-night-final.png) | ![v4 Babel Night](screenshots/v4-final/GC-03-babel-night-final.png) |

| `GC-01` Kettelhut Ink | `GC-03` Babel `+340 m` Star Deck · Day | Live 2D Spatial Atlas (`M`) |
| :---: | :---: | :---: |
| ![v4 Ink](screenshots/v4-final/GC-01-ink-final.png) | ![v4 Babel Day](screenshots/v4-final/GC-03-babel-day-final.png) | ![v4 Atlas](screenshots/v4-final/ui-atlas-overview-final.png) |

- **Single Source of Truth (`src/world-contract.js`):** Pure metric data (`1 unit = 1 m`), 5 vertical strata (`S1` `-132 m` to `S5` `+632 m`), 34 canonical Ring 1 parcels (`0` overlaps), 20 film interior portals, 7 closed transit loops (`<= 8.57%` road grade, `0%` adhesion rail grade), 9 parcel-anchored skybridges, 9 vertical lift shafts (`S1 → S5` including `gc01_balcony_lift` right on the `GC-01` deck), and 8 calibrated `1.33:1` Golden Cameras.
- **3-Ring Megalopolis Scale (`src/kits-3d.js`, `src/hero-babel.js`, `src/city-fabric.js`):** Zero-GC WebGL 2 instancing (`10,432` static + `623` dynamic instances in **5** base / **8** total draw calls, `68.1 ms` build): Ring 1 Hero Core (true `4.2 m` floor-to-floor fenestration, 4-tier setbacks, Babel's 12-step star-deck corbels & 48-fin drums) + Ring 2 dense wall-to-wall radial urban fabric (`547` collidable 3-layer blocks, `r = 215 → 980 m`, `0` overlaps) + Ring 3 endless horizon carpet (`958` silhouette blocks/smokestacks, `r = 980 → 2,400 m`).
- **Look-Dev, Living City & Audio (`src/lookdev.js`, `src/sim.js`, `src/audio.js`):** 4 silent-film visual modes (**Tinted 1927** with backlit 1927 orthochromatic haze, **Nitrate B&W**, **Kettelhut Ink**, **Stratigraphy**), Time of Day (`T`), Weather (`Y`), sweeping volumetric searchlights, world-space `4.2 m × 3.2 m` incandescent night windows with nitrate halation, articulated Hochbahn/Trench/Machine trains, 4 driveable 1920s motorcars (`E`), circling biplanes, 112 citizens/workers, kinetic Heart Machine machinery, swept vertical anti-tunneling physics + balcony/skybridge safety railings, and stratum-aware procedural Web Audio (`U`).
- **Criterion UI Shell & Zero-Overlap 2D Atlas (`src/ui-shell.js`, `src/atlas-2d.js`):** Uncluttered HUD (`F3`/`H` toggles engineering telemetry), Pause Menu (`Esc`), scrollable 5-stratum Architectural Dossiers with one-click *"Visit Landmark"*, Provenance Ledger, live 2D Spatial Atlas (`M`) with zero-overlap zoom-tiered labels & floating blueprint tooltips, and `1.33:1` Academy Photo Mode (`P`) with `1280×960` PNG export.

```sh
# Rebuild dist/metropolis-v4.html from modular src/
python3 tools/build_v4.py
# Run full Step 8 Playwright verification & regression suite
python3 tools/verify_v4_step8.py
```

---

## Two Active v3.3 Donor Candidates (Read-Only Reference)

Development recently branched across multiple AI collaborators (**Codex**, **Antigravity**, and **Claude**). Both v3.3 candidates are preserved untouched as read-only reference donors while all 27 earlier and parallel builds remain archived in [`releases/`](releases/README.md):

| Candidate A — 1st Favorite (**Codex**) | Candidate B — 2nd Favorite (**Antigravity**) |
| :---: | :---: |
| ![Codex Candidate](screenshots/evolution/10-candidate-codex-v3.3-grand-canyon.jpg) | ![Antigravity Candidate](screenshots/evolution/09-candidate-antigravity-v3.3.jpg) |
| **[`candidates/codex-v3.3-grand-canyon.html`](candidates/codex-v3.3-grand-canyon.html)** *(421 KB · also root [`index.html`](index.html))* | **[`candidates/antigravity-v3.3-first-person.html`](candidates/antigravity-v3.3-first-person.html)** *(178 KB)* |
| **Massive, atmospheric living city** built to aimlessly meander through: 283,771 static instances, all 20 original film interiors, 8 driveable 1920s cars, elevated/trench/cable railways, 16 lifts, scheduled citizens/traffic/aircraft, and the Grand Canyon study. *(Location fidelity still needs work, but the scale and atmosphere are the foundation.)* | **Clean-sheet outside test** that unlocked a far better **UI, menu hierarchy, architectural dossiers, and information/systems management**—plus five walkable vertical strata, Nitrate B&W / Tinted 1927 / Kettelhut Ink / Stratigraphy modes, weather, 1.33:1 photo capture, and an in-game Provenance Ledger. |

*Neither candidate is a finished 1:1 film reconstruction yet—both remain active works in progress measured against the binding [`RECONSTRUCTION.md`](RECONSTRUCTION.md) gates.*

### Plan to Merge Both Candidates into One

The next milestone uses **Candidate A (Codex)** as the primary world foundation and brings over **Candidate B's (Antigravity's)** superior interface and information architecture into **one unified single-file HTML city**:

1. **Keep the Massive, Atmospheric World (Candidate A — Codex):** Preserve the full 283k-instance city you can get lost in—all 20 film interiors, 8 driveable automobiles, multi-modal transit, 24-hour schedules, Canvas 2D fallback, and metre-scale clearance/grade diagnostics—while continuing to tighten location fidelity against the film.
2. **Port the Better UI, Menus & Information Systems (from Candidate B — Antigravity):** Adopt Antigravity's cleaner HUD, architectural dossiers, menu structure, information/systems organization, Provenance Ledger, and film-derived visual modes (Nitrate B&W, Tinted 1927, Kettelhut Ink, Stratigraphy).
3. **GC-01 Opening & Whole-City Verification:** Reconcile the opening Grand Canyon / Babel vista against calibrated film references, clear remaining legacy collision conflicts, and archive both standalone candidates once the merged build passes release gates.

Read the full side-by-side comparison and roadmap in **[`candidates/README.md`](candidates/README.md)**.

---

## Visual Evolution

From a 48 KB silent-film timing prototype (*The Heart Machine*) to a multi-AI architectural reconstruction:

| `v0.1.0` Heart Machine *(Codex · 48 KB)* | `v1.2` Living City *(Codex · 168 KB)* | `v2.0` Vertical City *(Codex · 225 KB)* |
| :---: | :---: | :---: |
| ![v0.1.0](screenshots/evolution/01-codex-v0.1.0-heart-machine.jpg) | ![v1.2](screenshots/evolution/03-codex-v1.2-monumental.jpg) | ![v2.0](screenshots/evolution/04-codex-v2.0-vertical-city.jpg) |

| `v2.3` Radial City *(Codex · 287 KB)* | `v2.8` Human Scale *(Codex · 354 KB)* | `v3.2` World Recovery *(Codex · 402 KB)* |
| :---: | :---: | :---: |
| ![v2.3](screenshots/evolution/05-codex-v2.3-radial.jpg) | ![v2.8](screenshots/evolution/06-codex-v2.8-human-scale.jpg) | ![v3.2](screenshots/evolution/07-codex-v3.2-world-recovery.jpg) |

Read the complete screenshot-by-screenshot chronicle in **[`docs/EVOLUTION.md`](docs/EVOLUTION.md)**.

---

## How to Play

Download either candidate HTML file—or root [`index.html`](index.html)—and open it directly in any modern desktop browser with WebGL enabled. No build step, server, package manager, or internet connection is required.

| Key | Action |
| --- | --- |
| `WASD` / Arrow keys | Move / drive |
| Mouse / `IJKL` | First-person look (`Esc` opens menu / releases pointer lock) |
| `Shift` / `Space` | Slow walk / handbrake · Jump |
| `Tab` | Toggle 1st / 3rd-person driving camera |
| `E` / `Q` | Interact: enter/exit car, board train, ride lifts up/down |
| `1` – `8` | Snap to calibrated `1.33:1` Golden Cameras (`GC-01` – `GC-08`) |
| `M` | Live 2D Spatial Atlas / Master Plan |
| `P` | `1.33:1` Academy Photo / Postcard Mode (PNG export) |
| `G` / `T` / `Y` / `U` | Cycle Film Mode · Time of Day · Weather · Mute Audio |
| `F` / `V` / `F3` (`H`) | Toggle `1.33:1` Matte · Fly Mode · Engineering Telemetry |

---

## Repository Layout

The root directory is intentionally kept light and organized:

```text
.
├── index.html             # Default playable root entry point (Codex Grand Canyon candidate)
├── dist/metropolis-v4.html# Compiled v4.0 Clean-Sheet Studio Rebuild (single offline HTML)
├── src/                   # Modular v4.0 department sources (contract, atlas, kits, babel, fabric, lookdev, sim, audio, ui)
├── README.md              # Project overview, v4.0 rebuild, active candidates & visual evolution
├── RECONSTRUCTION.md      # Binding film-derived reconstruction standard & acceptance gates
├── AGENTS.md              # Repository, v4.0 pipeline, and contributor rules
├── LICENSE                # Apache-2.0 license
├── candidates/            # Read-only v3.3 donor candidates + merge plan
├── releases/              # All 27 archived HTML builds organized by originating AI (Codex / Antigravity / Claude)
├── docs/                  # Evolution narrative (EVOLUTION.md), CHANGELOG.md, CIVIL-SURVEY.md
├── screenshots/           # Evolution gallery, Civil Survey captures, and v4.0 gate captures
├── world/                 # Canonical 3.0 recovered world baseline, clearance register & CANYON.md
└── tools/                 # v4.0 builder (build_v4.py) & Playwright verification/regression scripts
```

---

## Credits & Historical References

Inspired by *Metropolis* (1927), directed by Fritz Lang, written by Thea von Harbou, with production design by Otto Hunte, Erich Kettelhut, and Karl Vollbrecht, acknowledging the restoration work associated with the Friedrich-Wilhelm-Murnau-Stiftung.

- [Metropolis architectural reference material (Neugraphic)](https://www.neugraphic.com/metropolis/metropolis-text1.html)

Project direction and iterative design: **Daniel Madden**. AI-assisted development, architectural studies, and testing across **Codex (ChatGPT / OpenAI)**, **Antigravity**, and **Claude**.

This is an independent, unofficial project not affiliated with the film's rights holders, restorers, Criterion Collection, or Kino Lorber. Reconstructed geography is interpretive where historical evidence is incomplete.

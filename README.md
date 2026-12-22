# METROPOLIS (1927)

**An imagined city. A century-old film. One HTML file.**

> **A historically grounded, spatially faithful, film-derived reconstruction of the city of Metropolis as depicted on screen and in surviving production art.**

An independent, offline, zero-dependency 3D reconstruction of Fritz Lang's 1927 film—each playable build lives inside a single self-contained HTML file with procedural WebGL rendering and Web Audio.

**[Binding Reconstruction Standard](RECONSTRUCTION.md)** · **[v4.0 Heroic Film-Still Gallery](screenshots/v4-gallery/GALLERY.md)** · **[Evolution Story & Screenshots](docs/EVOLUTION.md)** · **[Archived Donors](candidates/README.md)** · **[Full Archive by AI](releases/README.md)** · **[Contributor Rules](AGENTS.md)**

---

## v4.0 Unified Studio-Pipeline Build (Current Default)

**Playable Single-File Deliverable:** root [`index.html`](index.html) *(exact copy of [`dist/metropolis-v4.html`](dist/metropolis-v4.html) · 362 KB · offline, zero dependencies · compiled from modular `src/` via `python3 tools/build_v4.py`)*

Built cleanly from the ground up through a gated **2D → 2.5D → 3D** studio pipeline, unifying the monumental scale and Tower of Babel presence of `codex-v3.3` with the 5-stratum discipline, visual modes, and Criterion-style UI/dossiers of `antigravity-v3.3` (both v3.3 donors remain untouched in the archive under `candidates/`):

| `GC-01` Grand Canyon · Day (`Tinted 1927`) | `GC-01` Grand Canyon · Metropolis Night | Florence Perimeter Blocks & Light-Wells |
| :---: | :---: | :---: |
| ![v4 GC-01 Day](screenshots/v4-final/GC-01-day-final.png) | ![v4 GC-01 Night](screenshots/v4-final/GC-01-night-final.png) | ![v4 Florence Blocks](screenshots/v4-partywall/03-radial-blocks-aerial.png) |

| `S3` Street Intersection · Night Lamps | `S1` Workers' City Crypt · Alarm Gong | Continuous Grand Canyon Party-Wall |
| :---: | :---: | :---: |
| ![v4 Street Night](screenshots/v4-ground-and-crypt/02-street-night-lamps.png) | ![v4 Workers Crypt](screenshots/v4-ground-and-crypt/04-workers-plaza-gong.png) | ![v4 Canyon Party-Wall](screenshots/v4-partywall/01-canyon-wall-perspective.png) |

*Browse all 22 HUD-free `1280×960` (`1.33:1`) film-still comparisons across all 5 vertical strata in **[`screenshots/v4-gallery/GALLERY.md`](screenshots/v4-gallery/GALLERY.md)**.*

- **Single Source of Truth (`src/world-contract.js`):** Pure metric data (`1 unit = 1 m`), 5 vertical strata (`S1` `-132 m` to `S5` `+632 m`), 34 canonical Ring 1 parcels (`0` overlaps), 20 film interior portals, 7 closed transit loops (`<= 8.57%` road grade, `0%` adhesion rail grade), 9 parcel-anchored skybridges, 9 vertical lift shafts (`S1 → S5` including `gc01_balcony_lift` right on the `GC-01` deck), and 8 calibrated `1.33:1` Golden Cameras.
- **Zero-Lot-Line Florence Perimeter Blocks & 3-Ring Scale (`src/kits-3d.js`, `src/hero-babel.js`, `src/city-fabric.js`):** Zero-GC WebGL 2 instancing (`17,487` static + `641` dynamic = `18,128` instances in **5** base / **8** total draw calls, `27.1 ms` build): Ring 1 Hero Core (true `4.2 m` floor-to-floor fenestration, shoulder-to-shoulder canyon party-wall infill wings, Babel's 12-step star-deck corbels & 48-fin drums) + Ring 2 **142** Florence-style zero-lot-line perimeter blocks with carved internal light-wells (*cortili*) and **1,704** abutting party-wall lots (`0` Ring 1 overlaps, unified OBB colliders) + Ring 3 endless horizon carpet (`1,096` blocks, `r = 980 → 2,400 m`).
- **Tactile `S3` Streetscape & `S1` Subterranean Crypt (`src/streetscape.js`, `src/kits-3d.js`, `src/greybox.js`):** Raised `+0.18 m` stone sidewalks with chamfered corners, recessed gutters, storm grates, manholes, crosswalks, night-illuminated Art Deco streetlights, 1920s traffic signal towers, stop signs, mailboxes, bins, hydrants, bollards, and storefront canopies—backed by hard physical colliders and car curb enforcement. Below ground, `S1` Workers' City is an enclosed brutalist crypt with coffered ceiling beams, 14 battered concrete piers, 20 slit-window tenements on `5.1 m` alleys under overhead pipes & catwalks, harsh cold damp slate-blue lighting, and thick low-lying damp haze.
- **Look-Dev, Living City & Audio (`src/lookdev.js`, `src/sim.js`, `src/audio.js`):** 4 silent-film visual modes (**Tinted 1927** with backlit 1927 orthochromatic haze, **Nitrate B&W**, **Kettelhut Ink**, **Stratigraphy**), Time of Day (`T`), Weather (`Y`), sweeping volumetric searchlights, world-space `4.2 m × 3.2 m` incandescent night windows with nitrate halation, articulated Hochbahn/Trench/Machine trains, 4 driveable 1920s motorcars (`E`), circling biplanes & 2 slow-gliding 1927 rigid dirigibles/zeppelins, 112 citizens/workers, kinetic Heart Machine machinery, swept vertical anti-tunneling physics + balcony/skybridge safety railings, and stratum-aware procedural Web Audio (`U`).
- **Criterion UI Shell & Zero-Overlap 2D Atlas (`src/ui-shell.js`, `src/atlas-2d.js`):** Uncluttered HUD (`F3`/`H` toggles engineering telemetry), Pause Menu (`Esc`), scrollable 5-stratum Architectural Dossiers with one-click *"Visit Landmark"*, Provenance Ledger, live 2D Spatial Atlas (`M`) with zero-overlap zoom-tiered labels & floating blueprint tooltips, and `1.33:1` Academy Photo Mode (`P`) with `1280×960` PNG export.

```sh
# Rebuild dist/metropolis-v4.html from modular src/
python3 tools/build_v4.py
# Run Playwright verification & heroic gallery suites
python3 tools/verify_v4_step8.py
python3 tools/verify_v4_ground_and_crypt.py
python3 tools/verify_v4_partywall.py
python3 tools/capture_hero_gallery.py
```

---

## Archived v3.3 Donor Candidates (Read-Only Reference)

Prior to the v4.0 unified studio-pipeline rebuild, development branched across multiple AI collaborators (**Codex**, **Antigravity**, and **Claude**). Both v3.3 donor candidates are preserved untouched as read-only reference archives under `candidates/`, while all 27 earlier and parallel builds remain archived in [`releases/`](releases/README.md):

| Donor Candidate A (**Codex**) | Donor Candidate B (**Antigravity**) |
| :---: | :---: |
| ![Codex Candidate](screenshots/evolution/10-candidate-codex-v3.3-grand-canyon.jpg) | ![Antigravity Candidate](screenshots/evolution/09-candidate-antigravity-v3.3.jpg) |
| **[`candidates/codex-v3.3-grand-canyon.html`](candidates/codex-v3.3-grand-canyon.html)** *(421 KB · preserved untouched)* | **[`candidates/antigravity-v3.3-first-person.html`](candidates/antigravity-v3.3-first-person.html)** *(178 KB · preserved untouched)* |
| **Massive, atmospheric living city** built to aimlessly meander through: 283,771 static instances, all 20 original film interiors, 8 driveable 1920s cars, elevated/trench/cable railways, 16 lifts, scheduled citizens/traffic/aircraft, and the Grand Canyon study. | **Clean-sheet outside test** that established the **UI, menu hierarchy, architectural dossiers, and information/systems management**—plus five walkable vertical strata, Nitrate B&W / Tinted 1927 / Kettelhut Ink / Stratigraphy modes, weather, 1.33:1 photo capture, and an in-game Provenance Ledger. |

Read the original side-by-side comparison and historical merge rationale in **[`candidates/README.md`](candidates/README.md)**.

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

Download root [`index.html`](index.html) (or [`dist/metropolis-v4.html`](dist/metropolis-v4.html)) and open it directly in any modern desktop browser with WebGL 2 enabled. No build step, server, package manager, or internet connection is required.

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
├── index.html             # Default playable root entry point (v4.0 unified studio-pipeline build)
├── dist/metropolis-v4.html# Compiled v4.0 single-file offline deliverable (identical to index.html)
├── src/                   # Modular v4.0 department sources (contract, atlas, kits, babel, fabric, lookdev, sim, audio, ui)
├── README.md              # Project overview, v4.0 unified build, archived donors & visual evolution
├── RECONSTRUCTION.md      # Binding film-derived reconstruction standard & acceptance gates
├── AGENTS.md              # Repository, v4.0 pipeline, and contributor rules
├── LICENSE                # Apache-2.0 license
├── candidates/            # Preserved read-only v3.3 donor candidates (Codex & Antigravity)
├── releases/              # All 27 archived HTML builds organized by originating AI (Codex / Antigravity / Claude)
├── docs/                  # Evolution narrative (EVOLUTION.md), CHANGELOG.md, CIVIL-SURVEY.md
├── screenshots/           # Evolution gallery, Civil Survey captures, and v4.0 gate/final captures
├── world/                 # Canonical 3.0 recovered world baseline, clearance register & CANYON.md
└── tools/                 # v4.0 builder (build_v4.py) & Playwright verification/regression scripts
```

---

## Credits & Historical References

Inspired by *Metropolis* (1927), directed by Fritz Lang, written by Thea von Harbou, with production design by Otto Hunte, Erich Kettelhut, and Karl Vollbrecht, acknowledging the restoration work associated with the Friedrich-Wilhelm-Murnau-Stiftung.

- [Metropolis architectural reference material (Neugraphic)](https://www.neugraphic.com/metropolis/metropolis-text1.html)

Project direction and iterative design: **Daniel Madden**. AI-assisted development, architectural studies, and testing across **Codex (ChatGPT / OpenAI)**, **Antigravity**, and **Claude**.

This is an independent, unofficial project not affiliated with the film's rights holders, restorers, Criterion Collection, or Kino Lorber. Reconstructed geography is interpretive where historical evidence is incomplete.

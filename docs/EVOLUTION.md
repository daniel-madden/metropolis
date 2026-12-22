# Evolution of Metropolis (1927)

How a 48 KB single-file silent-film timing prototype grew across 29 playable HTML builds—spanning **Codex**, **Antigravity**, and **Claude**—into two distinct candidate reconstructions preparing to merge into one.

> **Current status:** Two builds are active candidates in [`candidates/`](../archive/v3.3/README.md). All earlier milestones and parallel studies are preserved unmodified in [`releases/`](../archive/releases/README.md), organized by originating AI.

---

## 1. Origins: Buster Keaton to *The Heart Machine* (`0.1.0`)

The project began with an unusual design question: *could you build a first-person/arcade action game with zero weapons, driven entirely by timing, pursuit, and physical comedy?* Early experiments (*Close Calls* and an adaptation of Buster Keaton's *The Goat*, 1921) led to a second question: *how much of a 3D cinematic world can fit inside a single self-contained HTML file with zero external assets?*

*Metropolis* (1927) became the testbed. The very first build, **`v0.1.0` — The Heart Machine** (48 KB, Codex), packed a WebGL 2 gantry, stamping pistons, elevated rail, ten-hour clock, procedural Web Audio, and a "close calls" timing loop into one file.

![v0.1.0 Heart Machine](screenshots/evolution/01-codex-v0.1.0-heart-machine.jpg)
*`v0.1.0` — The Heart Machine (48 KB, Codex): stamping pistons, checkerboard industrial floor, elevated train, and "TAKE 01 · 0 CLOSE CALLS" timing loop.*

---

## 2. Campaign to Free-Roam Sandbox (`0.2` – `1.2`)

Over the next six Codex builds, the linear silent-film obstacle course transformed into an open city:

- **`0.2` Campaign & `0.3` Extended Campaign** (80–98 KB): Expanded into multi-movement film chapters.
- **`0.4` City Life** (75 KB): Pivoted from scripted objectives to free-roam exploration—citizens, scheduled trains, lifts, and a live minimap at South Terminal.
- **`1.0` Living World, `1.1` Living World UI, & `1.2` Monumental** (128–168 KB): Added period automobiles, named film districts (Stadium, Gardens, Cathedral, Rotwang, Yoshiwara, Babel), and a consolidated menu interface.

| `v0.4` — City Life (75 KB) | `v1.2` — Monumental / Living City (168 KB) |
| --- | --- |
| ![v0.4 City Life](screenshots/evolution/02-codex-v0.4-city-life.jpg) | ![v1.2 Monumental](screenshots/evolution/03-codex-v1.2-monumental.jpg) |

---

## 3. Vertical City, Radial Amphitheater & Human Scale (`1.4` – `2.8`)

Between `1.4` and `2.8` (all Codex), the project scaled vertically and adopted real civil-engineering discipline:

- **`1.4` – `2.0` Vertical City** (182–225 KB): Introduced elevated observation galleries, 24-hour citizen/transit schedules, aircraft corridors, and obstruction-aware rooftop searchlights.
- **`2.1` Refactored & `2.2` Uphill** (239–264 KB): Consolidated engine architecture, added Photo/Postcard Mode, continuous elevation surfaces, stairs, escalators, and inclined climbing railways.
- **`2.3` Radial City** (287 KB): Replaced the square surface grid with a five-spoke radial amphitheater centered on a monumental terraced New Tower of Babel.
- **`2.4` Archival & `2.5` Atmosphere** (302–312 KB): Introduced the Criterion/Kino-inspired archival menu system, City Atlas, rain/snow precipitation, shelter checks, and wet/snow surface shading.
- **`2.6` Streets & Motoring, `2.7` Civil Engineering, & `2.8` Human Scale** (332–354 KB): Added irregular outer wards, eight driveable 1920s automobiles with slope gravity, numerical grade audits (road ≤ 10%, adhesion rail ≤ 4.5%), 270 human-scale street-wall buildings, and metre-calibrated proportions.

| `v2.0` — Vertical City (225 KB) | `v2.3` — Radial City (287 KB) | `v2.8` — Human Scale (354 KB) |
| --- | --- | --- |
| ![v2.0 Vertical City](screenshots/evolution/04-codex-v2.0-vertical-city.jpg) | ![v2.3 Radial City](screenshots/evolution/05-codex-v2.3-radial.jpg) | ![v2.8 Human Scale](screenshots/evolution/06-codex-v2.8-human-scale.jpg) |

---

## 4. World Recovery, Reconstruction Standard & Civil Survey (`2.9` – `3.3`)

By `3.0`, the cumulative city had grown so complex that engine rewrites risked silently wiping out neighborhoods and film sets (as happened in the non-canonical `3.1 Rebuilt` branch). Three milestones stabilized the project:

- **`3.2` World Recovery** (402 KB, Codex): Recovered and archived all 132 static mesh buffers, 20 film interiors, and 500 documented clearance conflicts into the canonical [`world/`](../world/README.md) baseline.
- **Binding Reconstruction Standard (`RECONSTRUCTION.md`)**: Reframed the mission explicitly—*Metropolis* is not an Art Deco-inspired sandbox, but a historically grounded, film-derived reconstruction governed by 1927 film frames and UFA production art (Otto Hunte, Erich Kettelhut, Karl Vollbrecht), starting with the opening Grand Canyon / Babel vista (`GC-01`).
- **`3.3` Civil Survey** (405 KB, Codex): Repositioned the opening observer on the balcony, cleared 191 of the 500 legacy clearance conflicts, added oriented vehicle footprint checks, and recorded repeatable Playwright survey scripts (see [`CIVIL-SURVEY.md`](CIVIL-SURVEY.md)).

![v3.2 World Recovery](screenshots/evolution/07-codex-v3.2-world-recovery.jpg)
*`v3.2` — World Recovery (402 KB, Codex): canonical recovered world baseline preserving all 20 film interiors, streets, transit, and schedules.*

---

## 5. Multi-AI Divergence: Three Perspectives on the Film

With [`RECONSTRUCTION.md`](../RECONSTRUCTION.md) established, the same film-derived reconstruction challenge was explored across three AI systems—producing genuinely different architectural and engineering strengths:

### Claude — Minimal Strata Experiment *(Archived)*
[`releases/claude/metropolis-film-reconstruction.html`](../archive/releases/claude/metropolis-film-reconstruction.html) (24 KB) was a barebones single-file experiment that barely scratched the reconstruction brief—kept in the archive only for completeness.

![Claude Film Reconstruction](screenshots/evolution/08-claude-film-reconstruction.jpg)
*Claude experiment (24 KB, archived): minimal strata viewer kept for historical completeness.*

### Codex — Grand Canyon Study (**Candidate A — 1st Favorite**)
Building directly on the 3.3 Civil Survey runtime, Codex produced [`candidates/codex-v3.3-grand-canyon.html`](../archive/v3.3/codex-v3.3-grand-canyon.html) (421 KB, also root [`index.html`](../index.html)): reworking Babel's upper drums, five-point apron, and lantern, adding 13 canyon blocks, oblique railway and motor crossings, and a verified continuous walking route across floors 36, 50, 100, and 176—while retaining all 283,771 instances, 20 original film interiors, 8 driveable cars, and full living-city schedules (see [`world/CANYON.md`](../world/CANYON.md)). Location-by-location accuracy still has a long way to go, but atmospherically and in sheer wanderable scale it remains the primary favorite.

![Candidate A — Codex Grand Canyon](screenshots/evolution/10-candidate-codex-v3.3-grand-canyon.jpg)
*Candidate A — Codex Grand Canyon Study (421 KB, 1st Favorite).*

### Antigravity — First-Person Five-Stratum Reconstruction (**Candidate B — 2nd Favorite**)
Started as a clean-sheet outside test to benchmark the project from a fresh angle, Antigravity produced two iterative studies ([`study-1`](../archive/releases/antigravity/metropolis-study-1.html) and [`study-2`](../archive/releases/antigravity/metropolis-study-2.html), archived) before landing on [`candidates/antigravity-v3.3-first-person.html`](../archive/v3.3/antigravity-v3.3-first-person.html) (178 KB). That outside experiment unlocked a noticeably better **UI, menu hierarchy, architectural dossiers, and information/systems management**—alongside five walkable vertical strata, **Nitrate B&W / Tinted 1927 / Kettelhut Ink / Stratigraphy** visual modes, weather, 1.33:1 photo capture, cinema tour, and an in-game Provenance Ledger.

![Candidate B — Antigravity](screenshots/evolution/09-candidate-antigravity-v3.3.jpg)
*Candidate B — Antigravity First-Person Architectural Reconstruction (178 KB, 2nd Favorite).*

---

## 6. Next Chapter: Merging Both Candidates into One

Running an outside test paid off—each favorite now supplies a distinct half of the unified city:

- **Keep as the foundation (Candidate A — Codex):** The massive, atmospheric 283k-instance city that's genuinely fun to aimlessly meander through—all 20 original film interiors, 8 driveable period automobiles, multi-modal transit (elevated, trench, and cable/rack railways + 16 express lifts), 24-hour citizen/traffic/aircraft schedules, Canvas 2D fallback, and metre-scale civil-engineering diagnostics.
- **Port into it (from Candidate B — Antigravity):** The superior UI, cleaner menus, architectural dossiers, information/systems management, in-game Provenance Ledger, and Nitrate B&W / Tinted 1927 / Kettelhut Ink / Stratigraphy visual modes.

See [`candidates/README.md`](../archive/v3.3/README.md) for the full side-by-side comparison and step-by-step merge plan, and [`docs/CHANGELOG.md`](CHANGELOG.md) for the detailed release log.

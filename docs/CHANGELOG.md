# Changelog

Development history as documented across the project's iterations. See the [release archive](../releases/README.md) for actual file availability grouped by originating AI, and [Evolution](EVOLUTION.md) for the full visual narrative.

## Development history

The early prototypes evolved rapidly; the entries below group early milestones where an exact release-by-release record has not been established.

### 0.1.0 — The Heart Machine

- Original approximately 48 KB single-file 3D prototype.
- Industrial machinery, gantry environment, procedural rendering and audio, and multiple cameras.

### Early campaign, City Life, Living World, and Vertical City iterations

- Expanded into film-inspired chapters and objectives, then interconnected free-roam locations.
- Added citizens, portals, trains, elevators, upper galleries, and first-person exploration.
- Reconstructed Babel, the monumental skyline, and the opening observation balcony from visual references.
- Introduced the Atlas, direct travel, and progressively more detailed city activity.

### 2.0 — Vertical City

- Developed 24-hour occupancy and activity schedules, aircraft corridors, and rooftop searchlights with architectural occlusion.
- Expanded the city's elevated environments and visual density.

### 2.1 — Refactored

- Consolidated simulation, rendering, and UI organization; introduced spatial indexing and renderer reuse.
- Added diegetic transit boards, portal plaques, architectural commentary medallions, ambient audio, and Photo/Postcard Mode.

### 2.2 — Uphill

- Introduced continuous elevation surfaces, inclined transportation, stairs, escalators, and multimodal route guidance.
- Improved pedestrian orientation and three-dimensional aircraft paths.

### 2.3 — Radial City

- Replaced the square surface street plan with a five-spoke, ring-based amphitheater centered on Babel.
- Rebuilt the five-point crown and terraced tower at monumental scale.
- Revised climbing railway alignments and restored features from 2.1.

### 2.4 — Archival Edition

- Redesigned the HUD, City Atlas, menus, and PC keyboard controls.
- Introduced the archival disc-menu aesthetic, interactive map filters, and adjustable camera settings.

### 2.5 — Atmosphere Edition

- Condensed the menu hierarchy and separated the Atlas map from its scrollable directory.
- Added rain, snow, automatic weather transitions, surface shading, and weather audio.

### 2.6 — Streets & Motoring

- Replaced uniform outer rings with irregular wards, freeways, alleys, traffic circles, and service streets.
- Added eight driveable automobiles, street-network collision, improved traffic spacing, and aircraft separation guards.

### 2.7 — Civil Engineering Edition

- Regraded road and rail alignments, introduced gravity-aware automobile dynamics, and added the approximately 240-metre Babel collector.
- Added rack/cable guideways, leveled passenger compartments, reversing railway termini, and terminal housings.
- Introduced 190 human-scale street-wall buildings and numerical grade audits.

### 2.8 — Human Scale Edition

- Calibrated pedestrians, automobiles, portal openings, floor heights, and curb dimensions in metres.
- Increased street-wall infill to 270 buildings.
- Removed identified high-altitude ground-reaching bridge supports and introduced facade-linked architectural connections.
- Added under-track counterweight representations and refined first-person driving.
- Retained the original 20 film environments and existing diagnostic interfaces.


### 2.9 — Civil Clearance

- Added physical pedestrian clearance auditing, southern canyon pavement improvements and targeted infrastructure repairs.

### 3.0 — Cityscape

- Expanded population, vendors, period vehicle types and aviation; revised the opening cityscape.
- Retained the cumulative world and exposed remaining structural clearance conflicts.

### 3.1 — Film Reconstruction and Rebuilt (separate branches)

- Film Reconstruction: targeted architectural composition changes on the cumulative world.
- Rebuilt: independent engine rewrite that simplified world content; not the canonical world baseline.

### 3.2 — World Recovery

- Recovered and archived the complete 3.0 static geometry, world records and engineering defect register.
- Added reusable instance upload buffers, reduced-allocation collision queries, cached minimap, context-loss handling and telemetry.
- Reported preservation checks: 132/132 identical mesh buffers, 20/20 film destinations and unchanged road, transit and schedule records.
- Retained 500 blocked clearance samples as known defects; hardware GPU performance and exhaustive traversal remain unverified.

### Reconstruction governance — December 16, 2026

- Established [RECONSTRUCTION.md](../RECONSTRUCTION.md) as the binding film-derived reconstruction standard, including the source hierarchy, GC-01 opening-view acceptance procedure, period-informed inference and whole-city release gates.
- Updated README and AGENTS to explicitly reject generic Metropolis-inspired substitutes and distinguish archival world preservation from historical fidelity.
- Documentation-only change; playable 3.2 HTML and archived assets unchanged.

### 3.3 — Civil Survey (Codex)

- Repositioned the opening observer on the existing balcony and added camera projection diagnostics.
- Adjusted narrow-walk lamps, graded panels and stair treads. Replayed all 500 historical conflicts and cleared 191 records.
- Applied oriented traffic checks to driveable cars, corrected reverse pitch and checked passenger exits.
- Added current mesh hashes, browser captures, a clearance map and repeatable checks. See the [survey report](CIVIL-SURVEY.md) for unresolved issues.

### Multi-AI Divergence & Candidate Selection — December 16–17, 2026

- **Codex — Grand Canyon Study (`candidates/codex-v3.3-grand-canyon.html`, also root `index.html`, 421 KB):** Reworked Babel's upper drums, buttresses, roof apron and lantern; added 13 canyon blocks, three precinct annexes, two railway crossings, three motor decks, the west walk, exchange footbridge, floor 36 outlook, and tested a continuous route through floors 36, 50, 100 and 176. [See the comparison and limits](../world/CANYON.md). Selected as **Candidate A (1st Favorite)** for its massive, atmospheric, wanderable world.
- **Antigravity — First-Person Architectural Reconstruction (`candidates/antigravity-v3.3-first-person.html`, 178 KB):** Following two earlier architectural studies (archived under `releases/antigravity/`), built as a clean-sheet outside test featuring a walkable five-stratum reconstruction, superior UI/menus/architectural dossiers, Nitrate B&W / Tinted 1927 / Kettelhut Ink / Stratigraphy cutaway modes, weather, 1.33:1 photo mode, cinema tour, provenance ledger, and Web Audio. Selected as **Candidate B (2nd Favorite)** whose UI, info, and systems design will be ported into Candidate A.
- **Claude — Film-Derived Reconstruction Study (`releases/claude/metropolis-film-reconstruction.html`, 24 KB):** Compact single-file strata-and-shots study with evidence ledger and photo mode (archived).
- **Repository streamlining & complete archive recovery:** Recovered all 21 previously missing earlier Codex builds (`0.1.0` Heart Machine through `2.7` Civil Engineering) alongside earlier Antigravity and Claude builds; organized all archived versions by originating AI under `releases/`; isolated the two active favorite candidates under `candidates/`; documented the full visual evolution in [EVOLUTION.md](EVOLUTION.md).

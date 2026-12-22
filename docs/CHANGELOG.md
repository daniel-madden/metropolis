# Changelog

Complete development history of **Metropolis (1927)** from the earliest `v0.1.0` Heart Machine prototype through the `v3.3` multi-AI donor candidates and the `v4.0` clean-sheet studio-pipeline rebuild.

See [`archive/README.md`](../archive/README.md) for the preserved `v3.3` donor builds, [`releases/README.md`](../archive/releases/README.md) for earlier archived builds (`v0.1.0`–`v3.2`), and [`docs/EVOLUTION.md`](EVOLUTION.md) for the visual evolution chronicle.

---

## v4.0 — Clean-Sheet Studio-Pipeline Rebuild (December 2026)

Rebuilt from the ground up through a strict gated **2D → 2.5D → 3D** studio pipeline (`src/` → `tools/build_v4.py` → single-file `dist/metropolis-v4.html` / root `index.html`, ~368 KB, zero external dependencies), uniting the monumental living-city scale of `codex-v3.3` with the five-stratum discipline, visual modes, and Criterion-style UI of `antigravity-v3.3`.

### Full 2D Masterplan, Polar District Carving & `S0`–`S5` Landmark Overhaul
- **2D Polar Masterplan & `S0` Catacombs (`src/world-contract.js`, `src/city-fabric.js`, `src/atlas-2d.js`):** Added Stratum `S0` (`-135 m`), canonical ring roads (`220 / 520 / 880 m`), explicit polar district zones (`babel_plaza`, `grand_canyon`, `club_of_the_sons`, `old_quarter`, `yoshiwara_quarter`, `s2_machine_halls`, `s1_workers_city`, `s0_catacombs`), and **`LIFT_A`–`LIFT_D`** continuous express lift shafts. Carved all 5 surface districts out of Ring 2 skyscraper generation (`0` district violations, `0` road intersections) and upgraded the `M` 2D Atlas.
- **3D Surface Districts & `S2`/`S1`/`S0` Landmarks (`src/districts.js`, `src/greybox.js`, `src/lookdev.js`):** Built the North `S4` (`+45 m`) Classical Oval Stadium & Eternal Gardens, West Old Quarter Gothic Cathedral (`+118 m`) & Rotwang's crooked medieval house against Weimar skyscrapers, East Yoshiwara nocturnal quarter, `S2` Heart Machine & **10-Hour Decimal Clock** (strictly 10 divisions), `S1` Workers' City crypt & Shift Plaza, and `S0` candlelit **Maria's Chapel**.
- **Film-Accurate Chunky Babel (~2.5:1) & Zero-Moat `S3` Collar (`src/hero-babel.js`, `src/world-contract.js`):** Broadened Babel's 5-fold ziggurat footing (`BABEL_BASE_R = 165`, `BABEL_BUTTRESS_R = 215`, `BABEL_PLAZA_R = 220`, `INNER_SKYLINE_R = 235`), compressed apex to `+525 m`, and added a continuous zero-moat `S3` plaza collar (`0 VOID_FALL` across 432 radial samples).

### Kettelhut 5-Fold Babel, Standard FPS Controls, Dev Noclip (`N`) & 5-Gate Test Suite
- **Kettelhut's New Tower of Babel (`src/hero-babel.js`, `src/sim.js`):** Locked all shaft tiers, 5 primary buttress pylons, 10 flanking shoulder fins, `+340 m` & `+560 m` Star Deck corbels, 50 crown fins, and cupola apex (`+632 m`) to exact `72°` pentagonal symmetry; added 5 exposed exterior elevator batteries with 10 animated glowing lift cabs and accentuated Joh Fredersen's upper panoptic window band (`428–492 m`). Audit still: [`screenshots/v4/babel-detail-audit.png`](screenshots/v4/babel-detail-audit.png).
- **Standard PC FPS Controls & Dev Noclip (`src/greybox.js`, `src/styles.css`, `src/template.html`, `src/ui-shell.js`):** Enforced `pointer-events: none` on all non-interactive HUD overlays, safe Pointer Lock on canvas click with left-click drag and arrow-key look fallbacks, camera-relative `WASD` + `Shift` `2.2×` sprint, and toggleable **Dev Noclip (`N`)** with true 3D pitch-aware flight, `4×` boost, mouse-wheel speed scaling (`10–250 m/s`), and a `NOCLIP` HUD badge (auto-hidden in Photo Mode `P`). Verified via [`tools/verify_v4_controls.py`](../tools/verify_v4_controls.py).
- **Unified 5-Gate Zero-Footprint Test Suite (`tools/run_all_tests.py`):** Added `test_bundle_integrity.py`, `test_shaders_and_audio.py`, `test_ui_fuzz.py`, `test_perf_soak.py`, and `test_visual_diff.py` with golden `Nitrate B&W` baselines in `tools/baselines/` (`5/5 PASS`).

### Procedural Sky Dome, Sun/Moon Phases, Babel Sundial Shadow & Live Weather
- **Procedural 3D Sky Dome & Rolling Clouds (`src/lookdev.js`):** Replaced the flat daytime backdrop with an exact world-space inverse-VP ray sky dome featuring deep zenith-to-horizon gradients, animated 5-octave domain-warped FBM cloud decks with directional silver-lined rims, crisp Sun disc + atmospheric corona (`Dawn`/`High Noon`/`Dusk`), phased Moon disc (`uMoonPhase`) with lunar maria + high-altitude stars (`Metropolis Night`).
- **Analytic Babel Sundial Shadow (`src/lookdev.js`):** Added a zero-draw-call analytic shadow volume cast by the New Tower of Babel (`(0, -260)`, `+632 m`) along `uSunDir`/`uMoonDir` across the radial city.
- **Live Weather System (`src/lookdev.js`, `src/greybox.js`, `src/ui-shell.js`):** Added `Clear` → `Overcast` → `Rain` → `Snow` cycled via `R` (or `Y` / HUD pill): `Overcast` thickens cloud cover and mist; `Rain` adds 2,600 instanced slanted rain streaks + wet-asphalt streetlamp/sky reflections on `S3`; `Snow` adds drifting snow flurries + procedural rooftop/cornice snow dusting (`normal.y > 0.78`, `y >= 0`). Precipitation is strictly culled underground (`S1`/`S2` stay dry).
- **Verified Weather Suite ([`tools/capture_v4_weather.py`](../tools/capture_v4_weather.py)):** `0` console/page errors, `rainInS1: false`, `snowInS2: false`, `rainOnS3: true`, `6/6` HUD-free `1280×960` stills in [`screenshots/v4-weather/`](screenshots/v4-weather/).

### Release Pass — Default `Nitrate B&W` Grading, Conical Polar-Wedge City & Cleanup
- **Default `Nitrate B&W` Silver-Gelatin Grading (`src/lookdev.js`):** Promoted high-contrast 1927 UFA silver-gelatin monochrome to the default startup visual mode (keeping `Kettelhut Ink`, `Stratigraphy`, and `Tinted 1927` accessible via `G` and the HUD pill), tuned ink shadows, silver highlights, nitrate halation, and fine grain.
- **Fog-Blended Zeppelins (`src/sim.js`):** Fixed scalar RGB/cavity arguments for circling 1927 rigid dirigibles so they blend smoothly into world-space aerial haze instead of rendering as dark cutouts.
- **Polar-Wedge Florence Blocks & Subtle Radial Skyline Rise (`src/city-fabric.js`, `src/greybox.js`, `src/atlas-2d.js`):** Re-architected Ring 2 (`r = 212 → 980 m`) into `220` strict polar-wedge perimeter blocks with carved internal *cortile* light-wells and `3,542` zero-lot-line party-wall lots (`0` road intersections, `0` Ring 1 overlaps, exact `wedge` colliders), paired with `1,128` Ring 3 horizon blocks following a gentle radial height rise (`H(r)`) climbing organically toward Babel (`+632 m`).
- **Repository & Gallery Cleanup:** Moved `v3.3` donor candidates to [`archive/v3.3/`](../archive/v3.3/), consolidated the 10 curated `1280×960` (`1.33:1`) `Nitrate B&W` release stills into [`screenshots/v4/`](screenshots/v4/) via `tools/capture_v4_gallery.py`, and streamlined `README.md`.
- **Verified Release Metrics:** `32,549` total instances (`31,908` static + `641` dynamic) in `5` static base / `8` total GPU draw calls, `376,906–377,124 B` single-file HTML, `0` console/page errors, `0` Ring 2 road intersections, `10/10` HUD-free stills.

### Ground-Level Civil Infrastructure (`S3`), Workers' City Crypt (`S1`) & Party-Wall Infill
- **Tactile `S3` Streetscape (`src/streetscape.js`):** Added raised `+0.18 m` stone sidewalks with chamfered corners, recessed gutters, storm-drain grates, manholes, crosswalks, night-illuminated Art Deco streetlights, 1920s traffic signal towers, stop signs, mailboxes, trash bins, hydrants, bollards, and storefront canopies—backed by hard physical colliders and car curb enforcement.
- **Subterranean `S1` Workers' City Crypt (`src/kits-3d.js`, `src/lookdev.js`):** Enclosed `S1` (`y = -97.5 m`) with coffered ceiling beams, 14 battered concrete piers, 20 slit-window brutalist tenements on cramped `5.1 m` alleys under overhead pipes & catwalks, harsh cold slate-blue lighting, and thick low-lying damp haze; fleshed out the vaulted Catacombs crypt.
- **Ring 1 Party-Wall Canyon Infill:** Bridged non-street air-gaps along the Grand Canyon spine with zero-lot-line infill wings (`40–130 m`).

### Gated Pipeline Milestones (Phases 0–8)
- **Phase 0–2 (`src/world-contract.js`, `src/atlas-2d.js`):** Established the pure-data metric World Contract (`34` Ring 1 parcels, `20` interior portals, `7` closed transit loops, `9` skybridges, `9` lift shafts, `8` Golden Cameras at `1.33:1`) and interactive 2D Spatial Atlas (`M`) with automated overlap/clearance validation.
- **Step 3 (`src/greybox.js`):** Built the WebGL 2 greybox engine, first-person `WASD` traversal, swept vertical anti-tunneling collision, balcony/skybridge safety railings, `gc01_balcony_lift`, and full `S1 → S5` lift traversal.
- **Step 4 (`src/kits-3d.js`, `src/hero-babel.js`):** Implemented zero-GC instanced 1927 Art Deco modular kits (`4.2 m` floor rhythm, viaduct arches, socketed skybridges) and bespoke hero assets (Babel `+632 m` three-drum crown with 12-step star-deck corbels, Heart Machine, Gothic Cathedral, Rotwang's House, Club of the Sons Stadium).
- **Step 5 (`src/lookdev.js`):** Added German Expressionist chiaroscuro lighting, backlit 1927 orthochromatic haze, sweeping volumetric searchlights, Time of Day (`T`), Weather (`Y`), metric `4.2 m × 3.2 m` night windows with nitrate halation, and 4 visual modes.
- **Step 6 (`src/sim.js`, `src/audio.js`):** Added spline-driven Hochbahn/Trench/Machine trains, 4 driveable 1920s motorcars (`E`), circling biplanes & zeppelins, 112 citizens/workers, kinetic Heart Machine machinery, and stratum-aware procedural Web Audio (`U`).
- **Step 7–8 (`src/ui-shell.js`, `src/styles.css`):** Built the Criterion-inspired UI shell (`Esc` Pause Menu, Architectural Dossiers with *"Visit Landmark"*, Provenance Ledger, zero-overlap zoom-tiered 2D Atlas labels, `F3`/`H` telemetry toggle, and `P` `1.33:1` Photo Mode PNG export), plus the 22-shot multi-mode gallery ([`screenshots/v4-gallery/GALLERY.md`](screenshots/v4-gallery/GALLERY.md)).

---

## v3.3 — Multi-AI Donor Candidates & Civil Survey (December 2026)

- **Codex — Grand Canyon Study ([`archive/v3.3/codex-v3.3-grand-canyon.html`](../archive/v3.3/codex-v3.3-grand-canyon.html), 421 KB):** Reworked Babel's upper drums, buttresses, roof apron, and lantern; added 13 canyon blocks, three precinct annexes, two railway crossings, three motor decks, west walk, exchange footbridge, floor 36 outlook, and continuous route verification across floors 36, 50, 100, and 176. Selected as Donor A for living scale and atmosphere.
- **Antigravity — First-Person Architectural Reconstruction ([`archive/v3.3/antigravity-v3.3-first-person.html`](../archive/v3.3/antigravity-v3.3-first-person.html), 178 KB):** Clean-sheet five-stratum reconstruction establishing the Criterion-style menu hierarchy, Architectural Dossiers, Nitrate B&W / Tinted 1927 / Kettelhut Ink / Stratigraphy visual modes, weather, 1.33:1 photo mode, provenance ledger, and Web Audio. Selected as Donor B for UI and architectural discipline.
- **Claude — Film-Derived Reconstruction Study (`releases/claude/metropolis-film-reconstruction.html`, 24 KB):** Compact single-file strata-and-shots study with evidence ledger and photo mode.
- **Civil Survey & Reconstruction Governance:** Established [`RECONSTRUCTION.md`](RECONSTRUCTION.md) as the binding film-derived standard; replayed 500 historical clearance conflicts and cleared 191 records (see [`docs/CIVIL-SURVEY.md`](CIVIL-SURVEY.md)).

---

## v0.1.0 – v3.2 — Early Prototypes & World Recovery

- **`v3.2` World Recovery:** Recovered and archived complete `3.0` static geometry (`132/132` mesh buffers, `20/20` film destinations) with reusable instance upload buffers, cached minimap, and defect register.
- **`v3.1` Film Reconstruction & Rebuilt:** Separate experimental branches exploring targeted architectural composition changes vs. simplified engine rewrite.
- **`v3.0` Cityscape:** Expanded population, vendors, period vehicles, aviation, and revised opening cityscape.
- **`v2.8`–`v2.9` Human Scale & Civil Clearance:** Calibrated pedestrians, cars, portals, floor heights, and curbs in metres; increased street-wall infill to 270 buildings; added physical clearance auditing.
- **`v2.6`–`v2.7` Streets, Motoring & Civil Engineering:** Added 8 driveable automobiles, gravity-aware road/rail grading, 240 m Babel collector, rack/cable guideways, and 190 street-wall buildings.
- **`v2.3`–`v2.5` Radial City, Archival & Atmosphere Editions:** Replaced square grid with five-spoke radial amphitheater centered on Babel; introduced archival disc-menu UI, Atlas directory, weather, and weather audio.
- **`v2.0`–`v2.2` Vertical City, Refactored & Uphill:** Added 24-hour schedules, aircraft corridors, occluded rooftop searchlights, spatial indexing, Photo Mode, and continuous inclined elevation surfaces.
- **`v0.1.0`–`v1.x` Heart Machine → Living World:** Evolved from the original 48 KB single-file Heart Machine prototype into interconnected free-roam locations, citizens, trains, elevators, and first-person Babel views.

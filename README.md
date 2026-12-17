# METROPOLIS (1927)

**An imagined city. A century-old film. One HTML file.**

> **A historically grounded, spatially faithful, film-derived reconstruction of the city of Metropolis as depicted on screen and in surviving production art.**

This is an independent, explorable reconstruction of Fritz Lang's 1927 film, not an original city merely inspired by its aesthetics. Documented architecture, film compositions and production designs govern the actual geometry. Where evidence is incomplete, use the best defensible spatial inference and real 1920s infrastructure precedents. Explore as an ordinary citizen: walk, ride trains, drive period automobiles and inhabit the film's locations.

**[Binding reconstruction standard](RECONSTRUCTION.md)** · [Contributor instructions](AGENTS.md) · [Recovered world baseline](world/README.md)

The goal is the closest attainable 1:1 reproduction. The current build does not yet meet that goal: its opening vista does not reproduce the film's dense canyon, Babel's foreground occlusions, varied building silhouettes and crisscrossing bridges. Those are explicit reconstruction defects, not artistic preferences. Unknown dimensions and unseen places are documented interpretations, not authenticated historical facts.

The project is also an experiment in software minimalism: how much of a conventional video game can be expressed as executable instructions rather than distributed as assets?

> A city you can inhabit, not simply a film you can watch.

## Grand Canyon · work in progress

[Play the current study](index.html) · [Matched views](screenshots/canyon/compare.html) · [Source observations and walking route](world/CANYON.md)

The revised Babel roof, five-point apron and canyon crossings are part of the surface world. Use the south observation lift for the trestle outlook on 36 and the west arcade on 50. Follow the arcade to the cross-canyon bridge. The east lift returns to 100, where the office approach leads to the roof lift.

| Civil Survey with the study camera | Current geometry |
|---|---|
| ![Earlier geometry](screenshots/canyon/before-opening.jpg) | ![Current geometry](screenshots/canyon/after-opening.jpg) |

## Previous release

**Version 3.3 — Civil Survey** · development snapshot

The opening now looks over the observation parapet. Narrow pavements, graded road panels and stair treads have revised geometry. Cars check oriented vehicle footprints and passenger exit space.

- 265,231 static instances in 22 scenes, including all 20 original interiors.
- 1,149 road segments, 20,582 navigation nodes, 16 lifts and eight driveable cars.
- 309 of the original 500 blocked samples remain. Historical framing and sustained rendering performance remain under review.

[Survey, before and after views, test results and limitations](CIVIL-SURVEY.md) · [Clearance plan](world/clearance.svg) · [Recovered archive](world/README.md)

![Opening balcony](screenshots/survey/opening.jpg)

## Play

Download [`index.html`](index.html) from this repository and open it in a modern desktop web browser. The last archived build is [Version 3.3 — Civil Survey](releases/v3.3-civil-survey.html).

Browse the [version archive](releases/README.md) and [changelog](CHANGELOG.md) for the project's development history. The release inventory distinguishes archived files from historical descriptions.

1. Select **Enter City**.
2. Begin on the observation balcony overlooking Babel.
3. Explore freely, or press **M** to open the City Atlas and choose a destination.
4. Click the scene in first-person mode to engage mouse look. Press **Esc** to release it.

No installation, build process, package manager, account, server, or internet connection is required to run the downloaded game. External archival links require an internet connection. Browser policies may require a user interaction before audio can begin.

For the best experience, use a browser with hardware-accelerated WebGL 2. The software renderer is available as a fallback, although performance varies considerably by device.

## Features

### A living cinematic city

- Free exploration of interconnected film locations; fidelity to documented designs remains a release acceptance requirement.
- Five camera perspectives, including first-person pointer-lock exploration.
- Reconstruction of specific architectural forms from film stills and production designs, with period-informed extrapolation where evidence is missing.
- A radial Babel precinct surrounded by irregular neighborhoods, streets, alleys, roundabouts, service courts, cul-de-sacs, and expressways.
- Twenty film environments, with contextual interactions and film-event tableaux.
- Scheduled pedestrian, automobile, railway, and aircraft activity.
- A 24-hour simulated day, compressed into approximately 12 minutes in automatic mode.

### Transportation and physical scale

- Eight driveable 1920s-style automobiles with steering, throttle, reverse, braking, slope gravity, and parking.
- Elevated railway, trench railway, express lifts, escalators, stairs, and three cable/rack-assisted climbing railway lines.
- Physical routes between districts and elevated terraces, alongside optional direct travel through the Atlas.
- Meter-scale pedestrians, vehicles, doors, sidewalks, and architectural details.
- Grade-constrained roads and conventional adhesion rail, with separate inclined railway mechanics.
- Building-linked skybridges, under-deck trusses, and architectural service cores.

### Atmosphere, audio, and photography

- Automatic or manually selected time of day.
- Clear skies, East Coast rain, and winter snow.
- World-space precipitation, shelter checks, wet surface shading, and snow tinting.
- Obstruction-aware rooftop searchlights and silent-film-inspired grading.
- Procedurally synthesized score, transit cues, machinery, wind, and weather ambience.
- Photo/Postcard Mode with optional 1.33:1 Academy-ratio framing and PNG capture.
- An archival menu aesthetic inspired by Criterion Collection and Kino Lorber releases, with historical credits, references, and reconstruction notes.

## Controls

| Key | Action |
| --- | --- |
| `WASD` / Arrow keys | Move / drive |
| Mouse / `IJKL` | First-person look |
| `Shift` | Walk slowly / automobile handbrake |
| `Tab` | Cycle camera perspective |
| `E` / `Space` | Context interaction, board/alight, enter/exit automobile |
| `F` | Follow / stop following a citizen |
| `M` | City Atlas |
| `P` | Photo/Postcard Mode |
| `H` | Toggle HUD |
| `N` | Toggle minimap |
| `T` | Cycle lighting / time of day |
| `Y` | Cycle weather |
| `R` | Return to opening balcony |
| `Esc` | Pause, menu, back, or release pointer lock |

While driving, `W` accelerates, `S` brakes or reverses, and `A`/`D` steer. Touch movement and interaction controls are also included.

## Architecture

The application is deliberately distributed as one self-contained HTML document. Its internal systems include:

- **World generation:** procedural meshes, instanced architecture, deterministic placement, and terrain-aware building foundations.
- **Rendering:** WebGL 2 shaders and instanced geometry, with a Canvas 2D software renderer, lighting, occlusion, and atmospheric effects.
- **Simulation:** movement, vehicle physics, railway schedules, pedestrian routes, aircraft separation, and a shared city clock.
- **Navigation:** street and elevated walking graphs, collision/support surfaces, portal routing, minimap, and interactive Atlas.
- **Audio:** Web Audio synthesis with independent score, environmental effects, and master controls.
- **Interface:** inline HTML/CSS, keyboard and touch input, archival menus, and photography tools.
- **Diagnostics:** public `window.*` interfaces for inspecting geometry, routes, grades, schedules, and regression behavior.

No external libraries or assets are required at runtime. Source readability, reliable geometry, and measurable behavior take priority over minimizing every byte.

## Project origins

This project began with a different question: could I create a boomer shooter without giving the player a weapon?

Inspired by Buster Keaton, I began experimenting with *Close Calls*, a small browser game built around physical comedy, timing, pursuit, environmental hazards, and improvisation. An experiment adapting Keaton's *The Goat* (1921) extended that idea into a reusable library of silent-film-inspired gameplay mechanics.

The next question was how far browser-based graphics could be pushed in a single HTML file. *Metropolis* became the subject of that experiment. Its earliest prototype, *The Heart Machine*, was approximately 48 KB. It grew into a film-inspired campaign, then into a connected urban sandbox in which the player could inhabit the background of the original story.

As the city expanded, its development became increasingly concerned with architecture, transportation, human proportions, urban circulation, engineering, procedural simulation, and the relationship between software economy and visual ambition.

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

## Verification and diagnostics

The 2.8 development checks reported maximum sampled road and adhesion-rail grades of 9.50% and 4.00%, respectively, zero failures in the registered walking-surface audit, successful loading of all 20 interiors, and successful entry/exit tests for all eight driveable cars. These are scoped development results, not proof of exhaustive collision-free operation or structural engineering certification.

Open the browser developer console to inspect the simulation:

```javascript
window.radial23.state()
window.uphill22.walkTest()
window.streets26.airSweep()
window.civil27.audit()
window.civil27.railContinuity()
window.scale28.audit()
window.weather25.state()
```

Existing public interfaces include `metropolis`, `cityLife`, `livingWorld`, `uiDiagnostics`, `verticalCity`, `travel15`, `city18`, `city19`, `city20`, `radial23`, `uphill22`, `polish21`, `weather25`, `streets26`, and `civil27`. New iterations should preserve their existing contracts wherever possible.

## Development principles

- Keep the playable distribution self-contained in a single HTML file.
- Maintain the WebGL 2 and Canvas 2D rendering paths.
- Generate content procedurally rather than importing unnecessary assets.
- Preserve existing environments and gameplay unless a change is deliberate and documented.
- Use coherent units and shared world geometry for rendering, physics, and navigation.
- Treat source-film fidelity, visual composition, physical plausibility, and runtime efficiency as interconnected goals.
- Add measurable diagnostics and distinguish tested behavior from assumptions.

## Roadmap

Future work will prioritize collision and clearance auditing across the entire city, genuinely continuous building-to-building navigation, more detailed transportation interiors, richer street-level activity, improved performance at large world scales, expanded cinematic objectives, accessibility, and further refinement of historical visual references.

The goal is not simply to make the file bigger. It is to make the world inside it more convincing.

## Credits and historical references

Inspired by *Metropolis* (1927), directed by Fritz Lang, written by Thea von Harbou and featuring production design by Otto Hunte, Erich Kettelhut, and Karl Vollbrecht. The original film stars Brigitte Helm, Gustav Fröhlich, Alfred Abel, and Rudolf Klein-Rogge, among others. The game also acknowledges the restoration work associated with the Friedrich-Wilhelm-Murnau-Stiftung.

- [Metropolis architectural reference material](https://www.neugraphic.com/metropolis/metropolis-text1.html)
- [The Goat (1921) — Internet Archive](https://archive.org/details/CutTheGoat1921)

More production credits, reconstruction notes, and references are accessible in the game's Archive menu.

Project direction and iterative design: Daniel Madden. AI-assisted software development, prototyping, and testing using ChatGPT.

This is an independent, unofficial project. It is not affiliated with the film's rights holders, restorers, Criterion Collection, or Kino Lorber. The reconstructed geography is interpretive. References to historical works do not imply permission to redistribute third-party materials.

---

*An experiment in how much world can fit inside one file.*

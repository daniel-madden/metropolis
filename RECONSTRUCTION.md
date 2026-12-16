# Metropolis Reconstruction Standard

**Status:** Binding project requirements. Applies to every contributor, coding agent, refactor, generator, design change and release.

## 1. Mission

> A historically grounded, spatially faithful, film-derived reconstruction of the city of Metropolis as depicted on screen and in surviving production art.

This is a reconstruction, not an original city inspired by the film, a generic Art Deco sandbox, or a showcase for procedural generation. Aim for the closest attainable 1:1 reproduction of every documented place, object, architectural detail and spatial relationship. The aspirational test is whether the original UFA production designers could explore the world and recognize their work. Never claim that this subjective ideal has been met without evidence.

The film is the authority. The recovered 3.0 world and 3.2 runtime are preservation baselines, not historical authorities. Preserve their accumulated content by default; explicitly documented, reference-supported corrections to their geometry are required where they contradict the film. Do not freeze incorrect architecture merely to maintain old hashes. Never use engine simplification, performance, convenience or a successful test count to justify replacing known designs with generic substitutes.

## 2. Evidence hierarchy and reconstruction uncertainty

1. Finished 1927 film frames and sequences (record edition/restoration and timecode).
2. Surviving production photographs, miniature/set photographs, drawings and designs by Otto Hunte, Erich Kettelhut, Karl Vollbrecht and their collaborators. Record attribution, archive identifiers, variants and whether the design was actually used.
3. Cross-view spatial inference from multiple sources. Reconcile perspectives, occlusions, shared objects and miniature/compositing effects. Where views are irreconcilable, document the conflict, choose the least speculative solution and retain alternative evidence; the film takes priority over abandoned designs.
4. Documented contemporary precedents for unseen or ambiguous details: 1920s Berlin, New York, other period metropolitan architecture, municipal street sections, railways, bridges, industrial machinery, lighting, automobiles, signage, interiors and pedestrian life. Preserve the film's deliberate futuristic inventions rather than imposing historical realism on what is explicitly shown.
5. Best-fit engineering inference and restrained invention only where evidence and analogues run out. Keep it compatible with the documented world and distinguish it from fact.

A 1:1 reconstruction means one world unit equals one metre, and documented shapes, relative dimensions, materials, perspective and relationships are recreated as faithfully as evidence permits. Fictional absolute dimensions, unseen surfaces, exact colors in monochrome footage and off-camera geography are not uniquely recoverable. Record confidence, ranges and assumptions instead of asserting invented dimensions or colors as historical facts. Earlier estimates such as Babel's height are design hypotheses, not authenticated measurements. Revise them when evidence warrants it.

Maintain a versioned reference catalog: stable reference ID, source URL/accession, edition/frame/timecode or drawing identifier, attribution, rights status, observed details, uncertainty, matching world asset IDs and derived decisions. Do not republish archival images without establishing rights or permission; link to the source and retain private working references as needed.

## 3. Required first reconstruction: opening Grand Canyon / Babel vista

Reference ID GC-01: the project owner's supplied portrait-format cityscape image showing Babel behind a dense, asymmetrical canyon of buildings, transverse and oblique bridges, and lower street traffic. Exact archive accession/crop remains to be established. Compare additional frames and the supplied behind-the-scenes miniature photographs and concept drawings before locking geometry.

The default new game, free roam, restart and respawn must start at the same calibrated, physically accessible viewpoint, with the intended camera heading, pitch, field of view and reference framing. Do not arbitrarily preserve a floor number or coordinate if it produces the wrong composition. At other aspect ratios preserve the reference composition in a documented crop or framing mode rather than stretching geometry.

Required visible architectural relationships:

- Babel is a massive, recognizable, deeply ribbed, terraced landmark in the background, with its broad upper rotunda and flared crown. It is embedded in the city, partially occluded by many foreground and intermediate buildings. Do not isolate it in a broad empty plaza or show its entire base merely to demonstrate scale.
- Reconstruct the left-hand glazed, stepped building and surrounding darker foreground masses with individually modeled silhouettes, façade rhythms, corners and setbacks; the right-hand masonry/commercial frontage is an unequal, varied, continuous street wall, including visible vertical signage and projecting floors where supported by the reference.
- Layer foreground, midground and distant buildings with distinct heights, footprints, proportions, window patterns, materials and tonal values. Include buildings directly in front of Babel. Do not repeat interchangeable narrow procedural towers or leave open skyline gaps where the frame shows built mass.
- Multiple bridge decks cross the canyon at different heights and apparent diagonal angles. Reconstruct their individual endpoints, depth, deck thickness, trusses, supports and traffic; use multiple camera views to infer actual 3D headings rather than mistaking perspective diagonals for measured plan angles. Avoid a stack of parallel clone bridges. No prominent longitudinal bridge pointing from the player directly to Babel in this view.
- The depressed central rail corridor and adjacent curved motor roads, pavements, cross-canyon A-frame-supported span and layered traffic should be visible in the lower composition where supported by the chosen reference crop. Buildings, road alignments, supports, signs and aircraft must work together as actual geometry, not screen-space scenery.
- Reconstruct sign lettering (e.g. UTAMOH and other legible signs) from verified frames, respecting position, orientation, size and period typography. Do not invent unreadable lettering as fact.
- Match silhouette, relative occlusion, contrast, depth cues, façade light/dark values and traffic scale before adding bloom, haze or grain. Monochrome evidence constrains luminance; color choices must be documented interpretations unless supported by color production art/material evidence.

No painted background, skybox substitute, image billboard, camera-only illusion or forced-perspective prop is acceptable as a substitute for explorable buildings and infrastructure. Camera calibration is a tool to recover architecture, not a means of concealing missing architecture. The player must be able to turn around, descend, walk beneath the crossings, ride their transit and approach the same buildings from other angles.

### GC-01 acceptance procedure

Before any claim of opening-view fidelity:

1. Identify the precise reference image and crop, record camera parameters and annotated architectural landmarks in normalized image coordinates.
2. Render the actual runtime from the matching viewpoint in reference aspect ratio at fixed time/weather and repeatable simulation seed. Save full-resolution reference-linked render, annotated side-by-side and silhouette/edge overlay.
3. Compare Babel silhouette, crown width and elevation, building silhouettes, foreground occlusions, bridge endpoints/angles, street vanishing lines and visible traffic placement. Measure normalized screen-space control-point error and silhouette overlap; record per-feature results and uncertainties. Proposed initial engineering targets: median control-point error <= 2% of image diagonal, 90th percentile <= 5%, major silhouette IoU >= 0.85 where traceable. These are provisional design gates, not proof of historical accuracy; do not game the metrics or ignore qualitative discrepancies.
4. Verify all required architectural objects exist in the same world and are observable from multiple viewpoints. Demonstrate a physical route from the start to street level and to the visible crossings; verify clearance and transportation behavior.
5. Record pass/fail/unknown for each requirement and outstanding visual differences. A failed or unverified gate means the view remains incomplete. A more attractive screenshot or successful boot does not override failure.

## 4. Whole-city reconstruction program

The opening is the first anchor, not the entire project. Inventory every identifiable place and shot across the available film and surviving art, including daytime/nighttime city views, Babel crown/aerial views, overlapping transport decks, the Eternal Gardens, Club of the Sons stadium, Yoshiwara, Fredersen's office, Rotwang's house and laboratory, cathedral square/nave/roof, residences, shift exchange, M-Machine, Ten-Hour Clock, Heart Machine and original gantry, Workers' City, catacombs, escape routes, flood and reservoir infrastructure. Reconcile the 20 existing film-set records individually; names alone are not preservation. Add missing film-established sites rather than declaring the current list exhaustive.

For each anchor: build annotated reference inventory, recover visible assets and dimensions, calibrate cameras, reconcile neighboring views, construct the geometry, integrate physical circulation, compare runtime captures and record remaining discrepancies. Preserve the original scene-specific machinery and interactions unless a documented reconstruction requires correction.

Build unseen areas outward from these anchors: neighborhoods, service courts, shops, residential blocks, street walls, transport interchanges, underground connections, workshops and infrastructure. Use period precedents rather than uniform radial rings, a square grid, modern highway aesthetics or repetitive random tower placement. The Babel precinct may be radial where the evidence supports it, but the larger city's geography must reflect the observed complexity. Keep city activity period-appropriate: people of varied occupations, men and women, vendors, dogs, private cars, taxis, buses, delivery vehicles, trains and aircraft; use credible schedules, densities, vehicle scale and separation. No modern visual vocabulary unless explicitly justified by the fictional technology.

## 5. Canonical world and engineering

Maintain stable IDs and persistent world data for every district, building, room, street, elevation, bridge, station, portal, lift, track, surface, object and anchor viewpoint. Store source references, measured/inferred dimensions, confidence and reasons for changes. The recovered archive provides a starting inventory; selectively import better earlier assets and reconcile evidence-supported changes. Record geometry and route diffs against the preceding release, including every deliberate replacement/removal.

Derive rendered surfaces, collision volumes, occlusion, movement support, AI routes, transit, Atlas and minimap from shared physical definitions. Build usable entrances and façade-to-façade crossings, not merely matching coordinates. Model grades, headroom, curvature, lane widths, curbs, ramps, rail termini, support structures, aircraft clearance and weather shelter coherently. Retain metre-scale human proportions. Ordinary road grade target <=10%; conventional adhesion rail target <=4.5%; steep climbs require appropriate cable/rack systems. These are project engineering constraints, not claims of exact historical standards. Explicitly reconcile dimensional conflicts rather than hiding them.

Preserve the full map and all original film environments, free-roam travel, climbing and local rail, express lifts, cars, pedestrian life, procedural audio, weather, lighting, photography, archive/credits, keyboard controls and verification capabilities. Optimize through batching, culling, LOD, buffers and simulation locality, not deleting districts or replacing documented designs. Keep the shipped runtime one offline self-contained HTML file. Development data and reference catalogs can be separate.

## 6. Release gates and agent workflow

For every architectural task: read this document and AGENTS.md; inspect actual sources and existing geometry; identify affected references/asset IDs; plan explicit changes; implement; compare before/after geometry and calibrated views; test actual gameplay and report limitations. Use authoritative source URLs and distinguish observed facts from inferred geography. No generic procedural substitutions for documented objects. Do not claim completeness from counts, hashes, fast travel or graph connectivity alone.

Required release evidence: world inventory/diff; calibrated visual comparisons for affected anchors; physical clearance and continuous traversal tests; meaningful journeys (worker commute, visitor, motorist, vertical transit, film-view visit); regression checks for preserved systems; measured performance on identified hardware if claimed. Preserve unresolved defects and uncertainty in the register. A release may be an explicitly labeled work-in-progress but must never claim faithful reconstruction or showcase readiness while required checks fail.

Keep root index.html as the current playable build; preserve immutable release snapshots and original archive parts. Update README, changelog, reference/asset records and tests with every release. Never force-push over earlier work.

## 7. Current status

3.2 is the best recovered-world foundation so far, not a film-faithful finished city. Its opening still fails GC-01: Babel is too isolated, foreground/midground massing and building variety are inadequate, and bridge composition does not reproduce the reference. The reported 500 blocked clearance samples remain an engineering defect register. Neither exact visual fidelity nor sustained 60 FPS nor exhaustive physical traversal has been demonstrated. Recover and correct, do not regenerate or conceal.

## 8. Initial archival research entry points

- [MoMA: Fritz Lang, Metropolis, 1927](https://www.moma.org/collection/works/299946) — film collection record.
- [MoMA: film still from Metropolis](https://www.moma.org/audio/playlist/296/4382) — institutional still reference.
- [Deutsche Kinemathek: Graphics Archive](https://www.deutsche-kinemathek.de/en/research/archives/graphics-archive) — set-design and film graphics holdings.
- [Deutsche Kinemathek: Modern Cinema – Film in the Weimar Republic](https://www.deutsche-kinemathek.de/en/visit/exhibitions/modern-cinema-film-weimar-republic) — includes a Kettelhut city design; distinguish early concept variants from the final film.
- [Deutsche Kinemathek: The Complete Metropolis](https://www.deutsche-kinemathek.de/en/gallery/complete-metropolis) — archival exhibition material.
- [European Film Gateway: Deutsches Filminstitut costume and set designers collections](https://ftp.europeanfilmgateway.eu/it/content/deutsches-filminstitut-costume-and-set-designers%E2%80%99-collections) — production-design collection descriptions.

These are research entry points, not a completed frame-by-frame corpus or confirmation of the exact accession of the user's supplied image.

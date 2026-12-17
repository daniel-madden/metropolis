# Civil Survey 3.3 · development record

This is a playable engineering revision of the recovered city. The historical reconstruction remains open. The checkout contained 2.8 and 3.2 snapshots and a 3.0 archive. Neither 3.1 branch was available locally. No missing release or interior was invented.

## Opening balcony

| Earlier survey pass | Revised observation point |
|---|---|
| ![Earlier balcony](../screenshots/survey/balcony-before.jpg) | ![Revised balcony](../screenshots/survey/opening.jpg) |

The original eye stood 1.63 m behind a parapet whose top is 58 cm below eye level. It hid much of the canyon. Moving the observer 1.07 m forward leaves 56 cm to the rail centreline. The landing still supports the player and the standing body clears the rail. Turning 6.30° toward the tower axis brings the tower nearer the centre. Both captures use the same architecture. The parapet, skyline, 1.68 m eye height, −4.30° pitch and 89° vertical lens remain unchanged. The crown still approaches the top edge and the lower street is largely obscured.

The [camera records](../world/views.json) include render-space basis vectors, degrees, viewport and normalized horizon. At 960 × 600 the opening horizontal field is 115.09° and the horizon is 46.18% down the image. Use survey33.camera() after a frame and survey33.project([x,y,z]) for normalized image coordinates measured from the upper left. Projection does not test occlusion. All views use existing places. The before image is from the engineering pass before moving the camera.

| Street | Gallery | Terminal |
|---|---|---|
| ![Boulevard](../screenshots/survey/street.jpg) | ![Crossing](../screenshots/survey/traffic.jpg) | ![Terminal](../screenshots/survey/terminal.jpg) |
| ![Lower district](../screenshots/survey/lower.jpg) | ![Workers](../screenshots/survey/workers.jpg) | ![Gantry](../screenshots/survey/gantry.jpg) |

[After dark](../screenshots/survey/nightfall.jpg) · [Clearance plan](../world/clearance.svg) · [All original samples](../world/clearance.csv)

## Evidence and architectural identity

The [reference catalog](../world/references.json) preserves 27 annotated records from world.json. R01 and R12 concern the opening, R09 the tower, R14 the sectional scheme, R16 production design, R20–R22 institutional records and R23–R24 architecture and images. The notes describe earlier work. The Murnau film record and Neugraphic essay returned HTTP 403 during this investigation. No independent frame, edition, accession, rights or timecode verification was possible. The survey measures game space only. The camera placement and civil details are design decisions. The tower proportions, canyon layering, outer wards, set-to-city connections and underground layout remain historically uncertain.

Use the recovered world.json and its scene/mesh paths as the baseline. The [runtime manifest](../world/simulation.json) records the current counts and SHA-256 for each path. Road IDs in the SVG and surface IDs in the [audit](../world/audit.json) index the unchanged radialPlan23.segments and walkSurfaces arrays respectively. Instance offsets within changed buffers are unstable. The old world32 manifest and expectations remain the historical comparison. Load the rooms before calling survey33.manifest() to hash all scenes in a secure browser context.

All 132 recovered buffers passed length and SHA-256 checks. The runtime retains 129 byte-identical buffers including the lower city and all 20 rooms. Surface boxes increased by 1,606, cylinders decreased by two and orbs by one. These changes include grade subdivision, stair alignment, lamp placement and the existing automated fixture and passage repair pass. The resulting 265,231 instances compare with 263,628 archived. Clearance-dependent pedestrian strips now yield 1,783 ambient slots and 137 vendor spots, previously 1,784 and 136. The 54 scheduled citizens, 396 traffic slots, 44 flight paths, 16 lift systems, eight driveable cars, 1,149 roads and 20,582 navigation nodes remain.

## Physical survey

The original 3 m audit tested 16,894 positions including repeated endpoints. All 500 blocked records were replayed directly against both HTML builds. They represent 381 distinct positions at micrometre precision. The remaining 309 records represent 254 positions. Sample IDs and repeats remain in the CSV. Obstacle groups are first-hit shape signatures, not proof of a structural defect.

- Narrow walks now place lamps 17 cm from the edge on a 30 cm base. This cleared 140 lamp records.
- Road panels crossing slope changes follow local chords with adaptive subdivision. The split trigger is 25 mm of sampled vertical deviation with a depth limit of nine. One further pavement record cleared. This is not a bound on all seams.
- Tread tops now meet the walking plane at mid-tread. Previously the high edge determined the whole tread height. Fifty records cleared. Step, head and body tolerances remain unchanged.
- The remaining street and sidewalk samples include elevated approach slabs and junction caps. Landings, station overlaps, stairs and gallery connections still need individual sectional review. Do not remove structural members on the strength of a single collision query.

The separate quarter-metre centreline test found support at all 24,892 samples but 1,078 blocked bodies. Its scope is registered walk surfaces, unlike the larger network sampled at 3 m. The legacy support test passed 15,603 probes. Neither certifies continuous headroom, wheelchair access, bridge endpoints or complete journeys.

## Movement and performance

Chromium loaded all 20 rooms via direct travel. Simulation tests started at selected positions. The player walked back and forward on the balcony, entered a car, drove about 2.3 m uphill, braked and exited. From the South Terminal lift the player ascended, walked to the platform, waited, boarded and alighted at Central Station without another position reset. Player cars now use oriented vehicle footprints, account for reversing on grades and check exit space against traffic and parked vehicles. Blocked exits, long drives, all junctions and complete worker, historian and nighttime journeys remain unverified.

The grade audit found a maximum 9.5% over 3,617 road and related surface samples and 4% over 107 adhesion samples. The checks now enforce 10% and 4.5%. Cable profiles are separate and reach 125.15%, requiring mechanical review. Rail continuity passed 29,995 time samples. The aircraft sweep passed 277,939 pair checks using the engine's vertically weighted separation metric.

WebGL 2 canvas captures used manual frame stepping. No page errors were recorded. One Canvas 2D render call at 800 × 560 took 6,287.5 ms in headless Chromium during parallel validation. Software rendering is slow. This is a single synchronous call, not sustained FPS, GPU time or hardware performance. Full audio, weather, lighting, traffic and gameplay regressions remain outstanding.

## Reproduction

From the repository root run python3 world/reassemble.py and serve the checkout with python3 -m http.server 8000 --bind 127.0.0.1. In another terminal run the following commands from the same directory. Validation uses Python Playwright and /usr/bin/chromium. Play requires only the HTML.

```sh
python3 tools/survey.py
python3 tools/register.py
python3 tools/replay.py
python3 tools/regression.py
cmp index.html releases/v3.3-civil-survey.html
```

The survey refreshes captures, camera records and a temporary audit in /tmp. The register consumes that audit. Regression refreshes the simulation report including machine-dependent timing. Preserve the original archive parts and older release snapshots.

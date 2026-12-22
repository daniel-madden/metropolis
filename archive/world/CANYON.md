# Grand Canyon · working reconstruction

[Compare the game captures with the GC-01 tracing](../screenshots/canyon/compare.html). All captures show the real WebGL 2 canvas in headless Chromium. The archived HTML remains unchanged. To isolate geometry, the comparison uses the study camera on both builds. The old floor 36 camera was placed in space where the new balcony now stands. Only the study has physical support there.

## Evidence

Numbers below follow the eleven images supplied with the correction. The edition, timecodes, drawing attribution and reproduction rights were not established. The trace is a manual reading of the portrait, with approximate edge positions in its original 500 by 630 coordinates. No source photograph is redistributed.

| Images | Visible relationships used | Model decisions and uncertainties |
|---|---|---|
| 01 | Latticed trestle, opposing projected deck angles, repeated square openings | South trestle between west-fin and east-grid. The lower road and rail cross at distinct headings. Floor 36 exposes both. The rendered road is flatter in projection. |
| 02, 03, 04, 05, 11 | Left stepped glazing, unequal right masonry wall, broad projecting shop floors, UTAMOH, staggered transverse traffic | west-glass, east-grid, east-sign, east-court, three intermediate annexes and oblique express. Lettering is on the right in the portrait. Images 03 and 11 show a different orientation. No second sign inferred. |
| 06 | Axial illuminated street with an exceptionally tall spire | Uncertain provenance. Excluded as evidence for Babel's roof. |
| 07, 08, 09 | Flared supports, raised round window banks, radial roof seams and five projecting points | Ten upper rib groups and five flares. The old 710 m mast was replaced by a lower, wider three-drum roof ending at 632 m. The apron spans 268 m nominally. Dimensions, the lift and its route are engineering interpretations. |
| 10 | Motor traffic and paired inclined supports at night | The 56 m crossing above the trench rests on inclined frames. The precise distance from the rail crossing is inferred. |

The model retains the original street graph. In the surface coordinate frame +Z faces south. The plan in index.html uses explicit west and east parcels, with setbacks from the railway median. The express from (−16, 294, 112) to (20, 294, 94) and the south trestle from (−24, 124, 144) to (24, 124, 136) are level. The adjacent motor decks are at 56, 92 and 278 m. These are ambient vehicles. The two railway shuttles cannot be boarded. The original player rail and car systems remain separate. Two buildings behind the canyon span existing ramp and stair approaches. Most new office floors remain inaccessible.

## Camera check

The eye remains at (0, 321.68, 187.53) m. The GC-01 fit uses yaw 170.26°, pitch 0.34°, vertical field 72° and horizontal field 59.94° at 600 × 756. Wider screens retain vertical field. Approximate portrait observations below use fractions from the left and top. The crown centreline and tip elevations informed this manual fit. Other views are exploratory.

| Feature | Supplied portrait | Game |
|---|---|---|
| Left crown tip | 0.01, 0.10 | 0.06, 0.08 |
| Right crown tip | 0.65, 0.09 | about 0.61, 0.11 at the occluding wall |
| End of stepped glass cornice | 0.17, 0.49 | 0.14, 0.42 |
| Right end of broad crossing | 0.54, 0.73 | 0.53, 0.71 |

The upper gallery cluster cuts across Babel too high. The foreground hides the west end of the express. The street bend and lower A-frame are difficult to see from the opening. Exact silhouette overlap, the original lens, cross-view consistency and the GC-01 acceptance thresholds remain unverified. The comparison page accepts a local copy of the original portrait alongside the renders.

## Continuous walk

The test presses Tab once for world-relative movement. From the balcony walk back to the centre of the deck and west to the lift. Stop at 36, walk out and back, then ride to 50. Walk east to the lamp-lined arcade, north to the exchange, east across the footbridge and north to the lift at (18, 40.4). Ride to 100 and head west to the middle gallery. Walk north to Z −56 and turn east for 7 m. Follow the spur north to the roof lift and select 176. Walk northwest from the lift and then north to the lantern.

[Movement test](../tools/canyon_walk.py) completed this route from a new game without jumps or position assignments. It reached (−0.13, 563.2, −168.12). All 1,719 quarter-metre probes on the 15 new surfaces found support and body clearance. The 309 blocked legacy records remained blocked. These checks do not certify all lateral clearance, façade junctions or vehicle paths.

The simulation loaded 283,771 static instances. Relative to 3.3 the surface changed by 18,514 boxes, 10 cylinders, 20 orbs, one fewer star layer and three fewer tapers. Lower-city and interior buffers matched the recovered archive. The simulation passed the car, lift, rail transfer, aircraft and grade checks. One headless software render took 6.77 s. Sustained hardware performance remains unverified.

For reproduction, serve the checkout on port 8000 and run the following from the root with Playwright and Chromium installed.

```sh
python3 tools/canyon_walk.py
python3 tools/canyon_views.py before
python3 tools/canyon_views.py after
python3 tools/replay.py
```

The 3.3 historical survey and release assets remain separate. This is an architectural work in progress.

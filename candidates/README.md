# Active Candidates & Merge Plan

> **Two builds are currently active candidates.** Every other build in this repository is archived under [`releases/`](../releases/README.md).

Rather than prematurely discarding either branch, both favorite reconstructions are kept side-by-side here while we plan and execute their merger into a single unified HTML distribution.

---

## Side-by-Side Comparison

| Attribute | Candidate A — 1st Favorite (**Antigravity**) | Candidate B — 2nd Favorite (**Codex**) |
| --- | --- | --- |
| **Playable file** | [`antigravity-v3.3-first-person.html`](antigravity-v3.3-first-person.html) | [`codex-v3.3-grand-canyon.html`](codex-v3.3-grand-canyon.html) *(also root [`index.html`](../index.html))* |
| **Originating AI** | Antigravity | Codex |
| **File size** | 178 KB (178,282 bytes) | 421 KB (421,434 bytes) |
| **SHA-256 (prefix)** | `8889ac99b811` | `814438845684` |
| **Core focus** | Film-derived architectural composition, five-stratum vertical cutaway, and period visual grading | Cumulative living-city simulation, civil engineering, and Grand Canyon structural study |
| **World & spaces** | Walkable Five-Stratum Spatial Atlas: Grand Boulevard Promenade, Babel Five-Pointed Star Deck, Babel Nocturnal Searchlights, A-Frame Pier & Hochbahn, Steel Lattice-Truss Overpass, Club of the Sons Stadium, Eternal Gardens, Yoshiwara, Gothic Cathedral, Rotwang's House, M-Machine (Moloch), Heart Machine, Workers' City, Catacombs, Full Stratigraphic Cutaway | 283,771 static instances across 22 scenes (including 20 original film interiors), 1,149 road segments, 20,582 navigation nodes, 13 canyon blocks, reworked Babel drums/apron, observation lifts (floors 36 / 50 / 100 / 176) |
| **Simulation & transit** | First-person exploration, camera presets, cinema tour, 10-Hour Shift / Moloch / Flood events, weather (Clear / Rain / Snow) | 8 driveable 1920s automobiles, elevated/trench/cable-rack railways, 16 express lifts, 54 scheduled citizens, 396 traffic slots, 44 flight paths, 24-hour day cycle, weather & shelter |
| **Visual & archival tools** | Nitrate B&W, Tinted 1927, Kettelhut Ink, Stratigraphy cutaway, 1.33:1 Academy matte PNG Photo Mode, built-in Provenance Ledger, Web Audio | WebGL 2 + Canvas 2D fallback, City Atlas directory, Criterion/Kino-inspired archival menus, 1.33:1 Photo/Postcard Mode, Web Audio, `window.*` engineering diagnostics |
| **Open limitations** | Lighter transit/vehicle simulation; smaller outer urban fabric than the 3.0/3.2 recovered world | Opening GC-01 silhouette/occlusion still under work; 309 legacy clearance conflicts remain; sustained hardware FPS unverified |

---

## Plans to Merge Both Candidates into One

The goal for the next major unified build is **one single-file HTML city** that unites Candidate A's visual authority and architectural clarity with Candidate B's living-city depth and engineering rigor—governed throughout by [`RECONSTRUCTION.md`](../RECONSTRUCTION.md):

1. **Adopt Candidate A's visual grading, architectural framing, and stratigraphic clarity**
   - Bring Candidate A's film-derived visual modes (**Nitrate B&W**, **Tinted 1927**, **Kettelhut Ink**, and **Stratigraphy cutaway**) and high-contrast silhouette/tonal discipline into the unified renderer.
   - Reconcile the GC-01 opening Grand Canyon vista using the stronger foreground occlusions, A-frame pier/Hochbahn geometry, steel lattice-truss crossings, and Babel crown proportions from both studies, verified against the GC-01 acceptance procedure.
2. **Preserve Candidate B's living-city simulation, 20 interiors, and civil engineering**
   - Keep the full cumulative world (all 20 film interiors, 8 driveable 1920s automobiles, elevated/trench/inclined railways, 16 express lifts, scheduled pedestrians/traffic/aircraft, and metre-scale grade constraints).
   - Maintain the Canvas 2D fallback, Web Audio synthesis, City Atlas, and `window.*` diagnostic and clearance-audit interfaces.
3. **Unify the Spatial Atlas, Provenance Ledger, and Photo/Cinema tools**
   - Combine Candidate A's Five-Stratum Provenance Ledger and Cinema tour with Candidate B's archival menus and City Atlas so every landmark documents its film/production-art evidence and uncertainty directly in-game.
4. **Ship as one verified single-file release**
   - Validate continuous physical traversal across strata, clear remaining legacy collision conflicts, benchmark real hardware frame rates, and archive both standalone candidates unchanged once the merged build passes release gates.

---

*See [`docs/EVOLUTION.md`](../docs/EVOLUTION.md) for the full screenshot-by-screenshot journey that led to these two candidates, and [`releases/README.md`](../releases/README.md) for every archived build organized by originating AI.*

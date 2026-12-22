# Active Candidates & Merge Plan

> **Two builds are currently active candidates.** Every other build in this repository is archived under [`releases/`](../releases/README.md).

Rather than prematurely discarding either branch, both favorite reconstructions are kept side-by-side here while we plan and execute their merger into a single unified HTML distribution.

---

## Side-by-Side Comparison

| Attribute | Candidate A — 1st Favorite (**Codex**) | Candidate B — 2nd Favorite (**Antigravity**) |
| --- | --- | --- |
| **Playable file** | [`codex-v3.3-grand-canyon.html`](codex-v3.3-grand-canyon.html) *(also root [`index.html`](../index.html))* | [`antigravity-v3.3-first-person.html`](antigravity-v3.3-first-person.html) |
| **Originating AI** | Codex | Antigravity |
| **File size** | 421 KB (421,434 bytes) | 178 KB (178,282 bytes) |
| **SHA-256 (prefix)** | `814438845684` | `8889ac99b811` |
| **Why it's a favorite** | **Atmosphere, sheer scale, and wanderability** — massive living city that's genuinely fun to aimlessly meander through | **Outside test that cracked UI, menus, and info management** — cleaner HUD, architectural dossiers, provenance ledger, and systems presentation |
| **World & spaces** | 283,771 static instances across 22 scenes (including 20 original film interiors), 1,149 road segments, 20,582 navigation nodes, 13 canyon blocks, reworked Babel drums/apron, observation lifts (floors 36 / 50 / 100 / 176) | Walkable Five-Stratum Spatial Atlas: Grand Boulevard Promenade, Babel Five-Pointed Star Deck, Babel Nocturnal Searchlights, A-Frame Pier & Hochbahn, Steel Lattice-Truss Overpass, Club of the Sons Stadium, Eternal Gardens, Yoshiwara, Gothic Cathedral, Rotwang's House, M-Machine (Moloch), Heart Machine, Workers' City, Catacombs, Full Stratigraphic Cutaway |
| **Simulation & transit** | 8 driveable 1920s automobiles, elevated/trench/cable-rack railways, 16 express lifts, 54 scheduled citizens, 396 traffic slots, 44 flight paths, 24-hour day cycle, weather & shelter | First-person exploration, camera presets, cinema tour, 10-Hour Shift / Moloch / Flood events, weather (Clear / Rain / Snow) |
| **Visual & archival tools** | WebGL 2 + Canvas 2D fallback, City Atlas directory, Criterion/Kino-inspired archival menus, 1.33:1 Photo/Postcard Mode, Web Audio, `window.*` engineering diagnostics | Nitrate B&W, Tinted 1927, Kettelhut Ink, Stratigraphy cutaway, 1.33:1 Academy matte PNG Photo Mode, Architectural Dossiers, built-in Provenance Ledger, Web Audio |
| **Open limitations** | Location-by-location film accuracy and GC-01 opening still need work; 309 legacy clearance conflicts remain; menus/info presentation are heavier; sustained hardware FPS unverified | Smaller outer urban fabric and lighter transit/vehicle simulation than the cumulative 3.0/3.2/3.3 world |

---

## Plans to Merge Both Candidates into One

Building **Candidate B (Antigravity)** as a fresh, outside test proved out a much cleaner way to organize UI, architectural information, menus, and system controls. The goal for the next unified build is to **keep Candidate A (Codex) as the massive, atmospheric world base and transplant Candidate B's interface, info architecture, and visual tools into it**—governed throughout by [`RECONSTRUCTION.md`](../RECONSTRUCTION.md):

1. **Preserve Candidate A's massive, meanderable living city**
   - Keep the full cumulative world (283k+ instances, all 20 film interiors, 8 driveable 1920s automobiles, elevated/trench/inclined railways, 16 express lifts, scheduled pedestrians/traffic/aircraft, and metre-scale grade constraints).
   - Maintain the Canvas 2D fallback, Web Audio synthesis, and `window.*` diagnostic and clearance-audit interfaces.
2. **Transplant Candidate B's superior UI, menus, and information management**
   - Bring over Antigravity's cleaner HUD, vertical stratigraphy navigation, architectural dossiers, and Provenance Ledger so every district and landmark surfaces clear historical context and uncertainty without cluttering exploration.
   - Adopt Antigravity's film-derived visual modes (**Nitrate B&W**, **Tinted 1927**, **Kettelhut Ink**, and **Stratigraphy cutaway**) alongside the unified Photo/Cinema controls.
3. **Improve location fidelity across the city**
   - Reconcile the GC-01 opening Grand Canyon vista and individual film locations (A-frame pier/Hochbahn, steel lattice-truss crossings, Babel crown proportions, and key film sets) against calibrated references.
4. **Ship as one verified single-file release**
   - Validate continuous physical traversal across strata, clear remaining legacy collision conflicts, benchmark real hardware frame rates, and archive both standalone candidates unchanged once the merged build passes release gates.

---

*See [`docs/EVOLUTION.md`](../docs/EVOLUTION.md) for the full screenshot-by-screenshot journey that led to these two candidates, and [`releases/README.md`](../releases/README.md) for every archived build organized by originating AI.*

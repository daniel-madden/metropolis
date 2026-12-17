# METROPOLIS (1927)

**An imagined city. A century-old film. One HTML file.**

> **A historically grounded, spatially faithful, film-derived reconstruction of the city of Metropolis as depicted on screen and in surviving production art.**

An independent, offline, zero-dependency 3D reconstruction of Fritz Lang's 1927 film—each playable build lives inside a single self-contained HTML file with procedural WebGL rendering and Web Audio.

**[Binding Reconstruction Standard](RECONSTRUCTION.md)** · **[Evolution Story & Screenshots](docs/EVOLUTION.md)** · **[Active Candidates & Merge Plan](candidates/README.md)** · **[Full Archive by AI](releases/README.md)** · **[Contributor Rules](AGENTS.md)**

---

## Two Active Candidates (Everything Else Is Archived)

Development recently branched across multiple AI collaborators (**Codex**, **Antigravity**, and **Claude**). Right now, **two builds stand as active candidates** while all 27 earlier and parallel builds are preserved untouched in [`releases/`](releases/README.md):

| Candidate A — 1st Favorite (**Codex**) | Candidate B — 2nd Favorite (**Antigravity**) |
| :---: | :---: |
| ![Codex Candidate](screenshots/evolution/10-candidate-codex-v3.3-grand-canyon.jpg) | ![Antigravity Candidate](screenshots/evolution/09-candidate-antigravity-v3.3.jpg) |
| **[`candidates/codex-v3.3-grand-canyon.html`](candidates/codex-v3.3-grand-canyon.html)** *(421 KB · also root [`index.html`](index.html))* | **[`candidates/antigravity-v3.3-first-person.html`](candidates/antigravity-v3.3-first-person.html)** *(178 KB)* |
| **Massive, atmospheric living city** built to aimlessly meander through: 283,771 static instances, all 20 original film interiors, 8 driveable 1920s cars, elevated/trench/cable railways, 16 lifts, scheduled citizens/traffic/aircraft, and the Grand Canyon study. *(Location fidelity still needs work, but the scale and atmosphere are the foundation.)* | **Clean-sheet outside test** that unlocked a far better **UI, menu hierarchy, architectural dossiers, and information/systems management**—plus five walkable vertical strata, Nitrate B&W / Tinted 1927 / Kettelhut Ink / Stratigraphy modes, weather, 1.33:1 photo capture, and an in-game Provenance Ledger. |

*Neither candidate is a finished 1:1 film reconstruction yet—both remain active works in progress measured against the binding [`RECONSTRUCTION.md`](RECONSTRUCTION.md) gates.*

### Plan to Merge Both Candidates into One

The next milestone uses **Candidate A (Codex)** as the primary world foundation and brings over **Candidate B's (Antigravity's)** superior interface and information architecture into **one unified single-file HTML city**:

1. **Keep the Massive, Atmospheric World (Candidate A — Codex):** Preserve the full 283k-instance city you can get lost in—all 20 film interiors, 8 driveable automobiles, multi-modal transit, 24-hour schedules, Canvas 2D fallback, and metre-scale clearance/grade diagnostics—while continuing to tighten location fidelity against the film.
2. **Port the Better UI, Menus & Information Systems (from Candidate B — Antigravity):** Adopt Antigravity's cleaner HUD, architectural dossiers, menu structure, information/systems organization, Provenance Ledger, and film-derived visual modes (Nitrate B&W, Tinted 1927, Kettelhut Ink, Stratigraphy).
3. **GC-01 Opening & Whole-City Verification:** Reconcile the opening Grand Canyon / Babel vista against calibrated film references, clear remaining legacy collision conflicts, and archive both standalone candidates once the merged build passes release gates.

Read the full side-by-side comparison and roadmap in **[`candidates/README.md`](candidates/README.md)**.

---

## Visual Evolution

From a 48 KB silent-film timing prototype (*The Heart Machine*) to a multi-AI architectural reconstruction:

| `v0.1.0` Heart Machine *(Codex · 48 KB)* | `v1.2` Living City *(Codex · 168 KB)* | `v2.0` Vertical City *(Codex · 225 KB)* |
| :---: | :---: | :---: |
| ![v0.1.0](screenshots/evolution/01-codex-v0.1.0-heart-machine.jpg) | ![v1.2](screenshots/evolution/03-codex-v1.2-monumental.jpg) | ![v2.0](screenshots/evolution/04-codex-v2.0-vertical-city.jpg) |

| `v2.8` Human Scale *(Codex · 354 KB)* | `v3.2` World Recovery *(Codex · 402 KB)* | Claude Study *(Claude · 24 KB · Archived)* |
| :---: | :---: | :---: |
| ![v2.8](screenshots/evolution/06-codex-v2.8-human-scale.jpg) | ![v3.2](screenshots/evolution/07-codex-v3.2-world-recovery.jpg) | ![Claude](screenshots/evolution/08-claude-film-reconstruction.jpg) |

Read the complete screenshot-by-screenshot chronicle in **[`docs/EVOLUTION.md`](docs/EVOLUTION.md)**.

---

## How to Play

Download either candidate HTML file—or root [`index.html`](index.html)—and open it directly in any modern desktop browser with WebGL enabled. No build step, server, package manager, or internet connection is required.

| Key | Action |
| --- | --- |
| `WASD` / Arrow keys | Move / drive |
| Mouse / `IJKL` | First-person look (`Esc` releases pointer lock) |
| `Shift` | Slow walk / handbrake |
| `Tab` | Cycle camera perspective |
| `E` / `Space` | Interact, board transit, enter/exit car |
| `M` | City Atlas / Spatial Atlas |
| `P` | Photo / Postcard Mode (1.33:1 Academy matte & PNG export) |
| `T` / `Y` | Cycle time of day / weather |
| `R` | Return to opening vantage |

---

## Repository Layout

The root directory is intentionally kept light and organized:

```text
.
├── index.html             # Default playable root entry point (Codex Grand Canyon candidate)
├── README.md              # Project overview, active candidates, visual evolution & merge plan
├── RECONSTRUCTION.md      # Binding film-derived reconstruction standard & acceptance gates
├── AGENTS.md              # Repository and contributor rules
├── LICENSE                # Apache-2.0 license
├── candidates/            # The TWO active favorite candidates + merge plan
├── releases/              # All 27 archived HTML builds organized by originating AI (Codex / Antigravity / Claude)
├── docs/                  # Evolution narrative (EVOLUTION.md), CHANGELOG.md, CIVIL-SURVEY.md
├── screenshots/           # Evolution gallery, Civil Survey captures, and Grand Canyon comparisons
├── world/                 # Canonical 3.0 recovered world baseline, clearance register & CANYON.md
└── tools/                 # Playwright verification, clearance replay & regression scripts
```

---

## Credits & Historical References

Inspired by *Metropolis* (1927), directed by Fritz Lang, written by Thea von Harbou, with production design by Otto Hunte, Erich Kettelhut, and Karl Vollbrecht, acknowledging the restoration work associated with the Friedrich-Wilhelm-Murnau-Stiftung.

- [Metropolis architectural reference material (Neugraphic)](https://www.neugraphic.com/metropolis/metropolis-text1.html)
- [The Goat (1921) — Internet Archive](https://archive.org/details/CutTheGoat1921)

Project direction and iterative design: **Daniel Madden**. AI-assisted development, architectural studies, and testing across **Codex (ChatGPT / OpenAI)**, **Antigravity**, and **Claude**.

This is an independent, unofficial project not affiliated with the film's rights holders, restorers, Criterion Collection, or Kino Lorber. Reconstructed geography is interpretive where historical evidence is incomplete.

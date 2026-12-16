# Development instructions

## Governing mission — non-negotiable

> A historically grounded, spatially faithful, film-derived reconstruction of the city of Metropolis as depicted on screen and in surviving production art.

Read [RECONSTRUCTION.md](RECONSTRUCTION.md) **before any world, graphics, simulation, UI or engine work**. Its evidence hierarchy, opening-view GC-01 requirements, world preservation policy and release gates are binding. This is not a Metropolis-inspired city. Reconstruct the actual documented designs first; for unknown areas use evidence-based inference, real 1920s infrastructure and restrained best guesses. Label uncertainty. Film evidence outranks all previous builds; correct inaccurate geometry deliberately and record the diff. Engine refactoring must not silently redesign the city.

The current 3.2 build is a preservation baseline, NOT an accepted film-faithful reconstruction. The opening view must be rebuilt from actual film references, with dense building masses in front of Babel, varied silhouettes and façades, layered oblique/crisscrossing bridges and visible street infrastructure. Match calibrated reference views and test physical traversal; no generic procedural approximations or camera tricks. Do not call the result perfect or complete unless supported by recorded visual and engineering evidence.

## Existing repository requirements
- Treat root index.html as the current complete playable distribution. Keep HTML, CSS, JavaScript, WebGL 2, Canvas 2D fallback and procedural Web Audio in that single file.
- Preserve the 20 film environments, transportation, cars, schedules, weather, lighting, credits, references and public diagnostic interfaces unless a deliberate change is documented.
- Maintain one metre per world unit. Validate ordinary road grades, adhesion rail grades, continuous walkable surfaces, car collision and building-to-building bridge connections.
- Do not change archived HTML snapshots under releases/. For a new release, add an exact copy of the tested index.html under a new version-specific filename and update README.md, CHANGELOG.md and releases/README.md.
- Distinguish actual measured browser and geometry tests from untested assumptions. Do not claim universal regression coverage from sampled tests.
- Do not fabricate missing historical versions. Recover original files and record their provenance.
- Preserve the repository license and historical attribution. No external runtime dependencies.

- Canonical world baseline: the recovered 3.0 world in world/archive-parts. Engine refactors must preserve world identity and original film-set geometry; intentional architectural changes need explicit diffs and rationale.
- Do not equate room counts or graph connectivity with actual content preservation or physical clearance. Retain the known defect register and validate meaningful journeys.
- The 3.1 Film Reconstruction and 3.1 Rebuilt branches are distinct; do not treat the reduced rebuilt map as canonical.

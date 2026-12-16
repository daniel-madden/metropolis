# Development instructions

- Treat root index.html as the current complete playable distribution. Keep HTML, CSS, JavaScript, WebGL 2, Canvas 2D fallback and procedural Web Audio in that single file.
- Preserve the 20 film environments, transportation, cars, schedules, weather, lighting, credits, references and public diagnostic interfaces unless a deliberate change is documented.
- Maintain one metre per world unit. Validate ordinary road grades, adhesion rail grades, continuous walkable surfaces, car collision and building-to-building bridge connections.
- Do not change archived HTML snapshots under releases/. For a new release, add an exact copy of the tested index.html under a new version-specific filename and update README.md, CHANGELOG.md and releases/README.md.
- Distinguish actual measured browser and geometry tests from untested assumptions. Do not claim universal regression coverage from sampled tests.
- Do not fabricate missing historical versions. Recover original files and record their provenance.
- Preserve the repository license and historical attribution. No external runtime dependencies.

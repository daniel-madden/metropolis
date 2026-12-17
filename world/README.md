# Metropolis architectural recovery archive

The original 3.0 world is preserved as an exact 4,029,324-byte ZIP split into nine binary parts because of connector transfer limits. No geometry is omitted.

## Reassemble and verify

From the repository root, run:

```sh
python world/reassemble.py
```

The script concatenates parts 01–09 in order, checks length and SHA-256, verifies the ZIP directory and writes `world/Metropolis-World-Recovery-3.0.zip`.

SHA-256: `2ff98ea051ff8c26de7d63738e09b04ec10e658a933061d468705a62cf14c2af`

The archive contains world.json, mesh buffers for 22 scenes, primitive definitions, original source, engineering master plan and clearance-conflict records.

- [Master plan](Metropolis-3.0-Recovered-Master-Plan.svg)
- [Opening](../screenshots/Metropolis-3.2-Opening.png)
- [Original gantry](../screenshots/Metropolis-3.2-Gantry.png)
- [Atlas](../screenshots/Metropolis-3.2-Atlas.png)

## Preservation policy

The city is a persistent architectural asset. Refactoring the renderer must not silently regenerate the streets, neighborhoods or film environments. Preserve stable asset identities and compare generated geometry, mobility networks and meaningful gameplay journeys. Resolve the documented clearance defects deliberately.

The recovery report established 132 matching mesh buffers and 500 blocked sampled positions. These are historical development-test results, not new exhaustive verification by this repository upload. Exact film fidelity, hardware-accelerated performance and full traversal remain outstanding.

## Historical authority

Read [RECONSTRUCTION.md](../RECONSTRUCTION.md). The recovered archive is the baseline for content preservation, not a historically authoritative city plan. Reference-supported corrections are necessary where the film disagrees; preserve stable identities and document intentional geometry changes. The opening GC-01 composition is not yet accepted.

## Civil Survey 3.3

[Survey and reproduction instructions](../docs/CIVIL-SURVEY.md) · [Current plan](clearance.svg) · [Before and after register](clearance.csv) · [Current obstacles and surface tests](audit.json) · [Simulation and mesh hashes](simulation.json) · [Camera records](views.json) · [Inherited sources](references.json)

The reassembled ZIP is a generated local copy. The nine original parts remain authoritative.

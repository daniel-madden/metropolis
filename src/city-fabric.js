/**
 * METROPOLIS (1927) — v4.0 CITY SCALE EXPANSION (Ring 2 & Ring 3)
 *
 * Generates:
 *   - Ring 2 (r = 220 m -> 950 m around Babel): Deterministic radial + concentric
 *     playable Art Deco urban fabric with solid exterior colliders, extended S3
 *     drivable ground plane, elevated connector bridges, and zero overlap with
 *     any Ring 1 parcel, corridor (>= 4 m clearance), lift, or skybridge.
 *   - Ring 3 (r = 950 m -> 2,400 m): Dense outer horizon skyline of simplified
 *     silhouette mega-towers, ziggurats, and industrial smokestacks fading into
 *     atmospheric haze so no world edge is ever visible from Babel (+340m/+563m).
 *
 * Emits exclusively into METROPOLIS_KITS pre-allocated WebGL 2 instance pools
 * (ZERO extra draw calls, ZERO per-frame GC).
 */
(function (root) {
  "use strict";

  const C = root.METROPOLIS_CONTRACT;
  if (!C) {
    throw new Error("METROPOLIS_CONTRACT is required before city-fabric.js");
  }

  const TAU = Math.PI * 2;
  const babel = C.parcels.find((p) => p.id === "babel_tower");
  const CX = babel ? babel.x : 0;
  const CZ = babel ? babel.z : -260;

  // Deterministic Mulberry32 PRNG
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Distance from 2D point (px, pz) to segment (ax, az)-(bx, bz)
  function pointSegDist2D(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz;
    if (l2 < 1e-6) return Math.hypot(px - ax, pz - az);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  }

  // Ring 1 exclusion geometries (exterior parcels + corridors + skybridges + lifts)
  const ring1Parcels = C.parcels.filter((p) => p.stratum !== "S1" && p.stratum !== "S2");
  const ring2Blocks = [];     // { id, x, z, w, d, h, rotY, archetype }
  const ring2Roads = [];      // { kind: 'ring'|'spoke', r?, angle?, r0?, r1? }
  const ring3Blocks = [];     // { x, z, w, d, h }
  let built = false;

  const RING2_RADII = [285, 410, 550, 710, 880];
  const SPOKE_COUNT = 10;
  const CORRIDOR_MARGIN = 4.5; // Strictly >= 4.0 m clearance
  const PARCEL_MARGIN = 5.0;

  function isClearOfRing1(x, z, blockR) {
    // 1. Check all Ring 1 exterior parcels
    for (const p of ring1Parcels) {
      if (p.shape === "circle" || p.shape === "star5") {
        if (Math.hypot(x - p.x, z - p.z) < p.r + blockR + PARCEL_MARGIN) return false;
      } else {
        const hw = p.w * 0.5 + blockR + PARCEL_MARGIN;
        const hd = p.d * 0.5 + blockR + PARCEL_MARGIN;
        if (Math.abs(x - p.x) < hw && Math.abs(z - p.z) < hd) return false;
      }
    }
    // 2. Keep GC-01 canyon approach corridor (X in [-48, +48], Z in [-80, +220]) open
    if (Math.abs(x) < 48 + blockR && z > -80 - blockR && z < 220 + blockR) {
      return false;
    }
    // 3. Check all 7 transit corridors (>= 4.0 m clearance)
    for (const c of C.transitCorridors) {
      if (c.stratum === "S1" || c.stratum === "S2") continue;
      const minD = c.widthM * 0.5 + blockR + CORRIDOR_MARGIN;
      for (let i = 1; i < c.points.length; i++) {
        const a = c.points[i - 1];
        const b = c.points[i];
        if (pointSegDist2D(x, z, a[0], a[2], b[0], b[2]) < minD) return false;
      }
    }
    // 4. Check all 9 skybridges
    for (const sb of C.skybridges) {
      if (pointSegDist2D(x, z, sb.a[0], sb.a[2], sb.b[0], sb.b[2]) < sb.widthM * 0.5 + blockR + 4.0) {
        return false;
      }
    }
    // 5. Check all 8 lift shafts
    for (const l of C.liftShafts) {
      if (Math.hypot(x - l.x, z - l.z) < blockR + 8.0) return false;
    }
    return true;
  }

  function isClearOfRing2(x, z, blockR) {
    for (const o of ring2Blocks) {
      const oR = Math.hypot(o.w, o.d) * 0.5;
      if (Math.hypot(x - o.x, z - o.z) < blockR + oR + 5.0) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // GENERATE PLAN & EMIT INTO METROPOLIS_KITS ZERO-GC INSTANCE POOLS
  // ---------------------------------------------------------------------------
  function buildFabric(K) {
    if (built) return;
    built = true;

    const rng = makeRng(19270110);
    const { PAL, addBox, addCyl, addTaper, addBeam } = K;

    // 1. Extended S3 drivable ground disk out to r = 1,050 m + outer horizon apron to r = 2,600 m
    //    (Placed at y = -1.85 -> -0.15 so it sits cleanly beneath Ring 1's y = 0 street slab with zero z-fighting!)
    addCyl(CX, -2.0, CZ, 1050, 1.82, PAL.slate, 0.72);
    addCyl(CX, -2.4, CZ, 2650, 2.0, PAL.darkStone, 0.62);

    // 2. Ring 2 Radial + Concentric Street Network (visual ribbons at y = -0.14)
    for (const r of RING2_RADII) {
      ring2Roads.push({ kind: "ring", r });
      const segs = Math.max(48, Math.round(r / 10));
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * TAU;
        const a1 = ((i + 1) / segs) * TAU;
        const x0 = CX + Math.cos(a0) * r, z0 = CZ + Math.sin(a0) * r;
        const x1 = CX + Math.cos(a1) * r, z1 = CZ + Math.sin(a1) * r;
        // Skip segments cutting through Ring 1 canyon core
        if (Math.abs((x0 + x1) * 0.5) < 42 && (z0 + z1) * 0.5 > -65 && (z0 + z1) * 0.5 < 195) continue;
        addBeam([x0, -0.10, z0], [x1, -0.10, z1], 14.0, 0.22, PAL.roadDeck, 0.88);
      }
    }
    for (let k = 0; k < SPOKE_COUNT; k++) {
      const a = (k / SPOKE_COUNT) * TAU;
      ring2Roads.push({ kind: "spoke", angle: a, r0: 215, r1: 950 });
      // Skip southern spoke (a = PI/2 -> +Z) inside Ring 1 canyon where Grand Boulevard already runs
      const rStart = Math.abs(Math.sin(a) - 1.0) < 0.08 ? 465 : 215;
      const x0 = CX + Math.cos(a) * rStart, z0 = CZ + Math.sin(a) * rStart;
      const x1 = CX + Math.cos(a) * 950, z1 = CZ + Math.sin(a) * 950;
      addBeam([x0, -0.08, z0], [x1, -0.08, z1], 16.0, 0.24, PAL.roadDeck, 0.9);
    }

    // 3. Populate Ring 2 Playable Radial Urban Fabric (r = 220 m -> 950 m)
    const bandDefs = [
      { rIn: 228, rOut: 272, stepDeg: 11, hMin: 145, hMax: 285 },
      { rIn: 300, rOut: 392, stepDeg: 8.5, hMin: 120, hMax: 295 },
      { rIn: 426, rOut: 530, stepDeg: 7.2, hMin: 95,  hMax: 270 },
      { rIn: 568, rOut: 690, stepDeg: 6.2, hMin: 80,  hMax: 245 },
      { rIn: 728, rOut: 860, stepDeg: 5.5, hMin: 68,  hMax: 225 },
      { rIn: 896, rOut: 942, stepDeg: 5.2, hMin: 60,  hMax: 195 },
    ];

    const tones = [PAL.limestone, PAL.concrete, PAL.darkStone, PAL.slate, PAL.paleStone, PAL.bronze];
    let blockIdx = 0;

    for (const band of bandDefs) {
      const rMid = (band.rIn + band.rOut) * 0.5;
      const radialAvail = band.rOut - band.rIn;
      const subRings = radialAvail > 75 ? 2 : 1;

      for (let sr = 0; sr < subRings; sr++) {
        const rBase = subRings === 2
          ? band.rIn + radialAvail * (sr === 0 ? 0.28 : 0.72)
          : rMid;

        for (let deg = 0; deg < 360; deg += band.stepDeg) {
          // Leave clean radial spoke avenue corridors every 36 deg
          const modSpoke = ((deg % 36) + 36) % 36;
          if (modSpoke < 3.2 || modSpoke > 32.8) continue;

          const jitterA = (rng() - 0.5) * (band.stepDeg * 0.22);
          const a = ((deg + jitterA) * Math.PI) / 180;
          const r = rBase + (rng() - 0.5) * 8;
          const x = CX + Math.cos(a) * r;
          const z = CZ + Math.sin(a) * r;

          const w = 20 + rng() * 18;
          const d = 18 + rng() * 16;
          const blockR = Math.hypot(w, d) * 0.5;

          if (!isClearOfRing1(x, z, blockR)) continue;
          if (!isClearOfRing2(x, z, blockR)) continue;

          const archetype = Math.floor(rng() * 3); // 0: stepped ziggurat, 1: finned monolith, 2: courtyard block
          const h = archetype === 2
            ? band.hMin * 0.55 + rng() * 48
            : band.hMin + rng() * (band.hMax - band.hMin);
          const col = tones[Math.floor(rng() * tones.length)];
          const rotY = -a + Math.PI * 0.5;

          const blk = { id: `r2_${blockIdx++}`, x, z, w, d, h, rotY, archetype };
          ring2Blocks.push(blk);

          // Emit 1927 Art Deco architectural massing (recessed glass core + stone tiers + crown)
          const plinthH = Math.min(18, h * 0.16);
          addBox(x, 0, z, w + 0.6, plinthH, d + 0.6, PAL.darkStone, rotY, 0.85);

          if (archetype === 0) {
            // Stepped Art Deco Ziggurat (3 tiers with dark recessed glass for warm night windows!)
            const t1 = h * 0.62, t2 = h * 0.85;
            addBox(x, plinthH, z, w - 0.8, t1 - plinthH, d - 0.8, PAL.recessGlass, rotY, 0.58);
            addBox(x, plinthH, z, w, t1 - plinthH, d * 0.36, col, rotY, 0.94);
            addBox(x, t1, z, w * 0.74, t2 - t1, d * 0.74, PAL.recessGlass, rotY, 0.58);
            addBox(x, t1, z, w * 0.78, t2 - t1, d * 0.32, col, rotY, 0.96);
            addBox(x, t2, z, w * 0.48, h - t2, d * 0.48, PAL.paleStone, rotY, 1.02);
          } else if (archetype === 1) {
            // Expressionist Vertical-Finned Monolith
            const t1 = h * 0.78;
            addBox(x, plinthH, z, w - 0.8, t1 - plinthH, d - 0.8, PAL.recessGlass, rotY, 0.58);
            addBox(x, plinthH, z, w * 0.28, t1 - plinthH, d + 0.4, col, rotY, 0.95);
            addBox(x, t1, z, w * 0.66, h - t1, d * 0.66, col, rotY, 0.98);
          } else {
            // Weimar Mid-Rise Courtyard Block
            addBox(x, plinthH, z, w - 0.8, h - plinthH, d - 0.8, PAL.recessGlass, rotY, 0.58);
            addBox(x, plinthH, z, w, h - plinthH, d * 0.42, col, rotY, 0.92);
          }
        }
      }
    }

    // 4. Elevated Ring 2 Connector Bridges spanning cleanly between neighboring tall blocks
    let bridgeCount = 0;
    for (let i = 0; i < ring2Blocks.length && bridgeCount < 36; i += 6) {
      const a = ring2Blocks[i];
      if (a.h < 90) continue;
      let best = null, bestD = 72;
      for (let j = i + 1; j < ring2Blocks.length; j++) {
        const b = ring2Blocks[j];
        if (b.h < 90) continue;
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        if (dist > 34 && dist < bestD) {
          bestD = dist;
          best = b;
        }
      }
      if (best) {
        const by = Math.min(a.h, best.h) * (0.36 + (bridgeCount % 3) * 0.14);
        if (by >= 32) {
          addBeam([a.x, by, a.z], [best.x, by, best.z], 4.2, 2.2, PAL.steel, 0.92);
          bridgeCount++;
        }
      }
    }

    // 5. Ring 3 — Endless Horizon Megalopolis (r = 950 m -> 2,400 m, silhouette-focused, no colliders)
    const horizonRings = [
      { r: 1060, count: 48, hMin: 110, hMax: 320, wBase: 44 },
      { r: 1320, count: 54, hMin: 120, hMax: 350, wBase: 54 },
      { r: 1640, count: 60, hMin: 135, hMax: 390, wBase: 66 },
      { r: 2000, count: 64, hMin: 145, hMax: 420, wBase: 76 },
      { r: 2360, count: 60, hMin: 130, hMax: 380, wBase: 84 },
    ];

    for (let ri = 0; ri < horizonRings.length; ri++) {
      const hr = horizonRings[ri];
      for (let k = 0; k < hr.count; k++) {
        const a = ((k + (rng() - 0.5) * 0.45) / hr.count) * TAU;
        const r = hr.r + (rng() - 0.5) * 70;
        const x = CX + Math.cos(a) * r;
        const z = CZ + Math.sin(a) * r;
        const w = hr.wBase * (0.7 + rng() * 0.65);
        const d = hr.wBase * (0.65 + rng() * 0.6);
        const h = hr.hMin + rng() * (hr.hMax - hr.hMin);
        const col = tones[Math.floor(rng() * tones.length)];
        const rotY = -a;

        ring3Blocks.push({ x, z, w, d, h });

        // Industrial smokestack cluster on ~12% of outer parcels
        if (rng() < 0.12) {
          addBox(x, 0, z, w, h * 0.34, d, PAL.darkStone, rotY, 0.82);
          addTaper(x, h * 0.34, z, 5.2, h * 0.66, PAL.iron, 0.88);
        } else {
          // 2-tier silhouette mega-tower with recessed night-glow core (cavity = 0.58)
          const t1 = h * 0.72;
          addBox(x, 0, z, w, t1, d, PAL.recessGlass, rotY, 0.58);
          addBox(x, t1, z, w * 0.64, h - t1, d * 0.64, col, rotY, 0.94);
        }
      }
    }
  }

  // Independent automated overlap verifier for Ring 2 vs Ring 1 parcels & corridors
  function validateClearances() {
    let parcelOverlaps = 0;
    let corridorViolations = 0;
    for (const b of ring2Blocks) {
      const bR = Math.hypot(b.w, b.d) * 0.5;
      for (const p of ring1Parcels) {
        if (p.shape === "circle" || p.shape === "star5") {
          if (Math.hypot(b.x - p.x, b.z - p.z) < p.r + bR) parcelOverlaps++;
        } else {
          if (Math.abs(b.x - p.x) < p.w * 0.5 + bR && Math.abs(b.z - p.z) < p.d * 0.5 + bR) {
            parcelOverlaps++;
          }
        }
      }
      for (const c of C.transitCorridors) {
        if (c.stratum === "S1" || c.stratum === "S2") continue;
        const minD = c.widthM * 0.5 + bR + 4.0;
        for (let i = 1; i < c.points.length; i++) {
          const p0 = c.points[i - 1], p1 = c.points[i];
          if (pointSegDist2D(b.x, b.z, p0[0], p0[2], p1[0], p1[2]) < minD) {
            corridorViolations++;
          }
        }
      }
    }
    return {
      ok: parcelOverlaps === 0 && corridorViolations === 0,
      ring2BlockCount: ring2Blocks.length,
      ring3BlockCount: ring3Blocks.length,
      parcelOverlaps,
      corridorViolations,
    };
  }

  root.METROPOLIS_FABRIC = {
    center: [CX, CZ],
    ring2MaxRadius: 1050,
    buildFabric,
    getRing2Blocks: () => ring2Blocks,
    getRing2Roads: () => ring2Roads,
    validateClearances,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

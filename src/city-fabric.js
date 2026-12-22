/**
 * METROPOLIS (1927) — v4.0 STEP 8 URBAN DENSIFICATION (Ring 2 & Ring 3)
 *
 * Continuous, wall-to-wall 1927 megalopolis built strictly outside Ring 1:
 *   - Ring 2 (r = 215 m -> 980 m around Babel):
 *     Dense radial + concentric city blocks separated by real street widths
 *     (14-22 m avenues, 6-10 m side streets/alleys) with >= 4 m clearance from
 *     all Ring 1 parcels and transit corridors.
 *     3-Layer Urban Massing per Block:
 *       1. Continuous Perimeter Streetwalls (24-65 m) + sidewalk plinths
 *       2. Stepped Mid-Rise Infill (65-140 m)
 *       3. District Skyscraper Clusters (140-290 m) stepping down outward
 *   - Ring 3 (r = 980 m -> 2,400 m):
 *     Dense continuous horizon carpet (3x-4x massing blocks, industrial slabs,
 *     clustered mega-towers & smokestacks) fading seamlessly into backlit haze.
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

  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pointSegDist2D(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz;
    if (l2 < 1e-6) return Math.hypot(px - ax, pz - az);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  }

  const ring1Parcels = C.parcels.filter((p) => p.stratum !== "S1" && p.stratum !== "S2");
  const ring2Blocks = [];     // { id, x, z, w, d, h, rotY, district }
  const ring2Roads = [];      // { kind: 'ring'|'spoke', r?, angle?, r0?, r1? }
  const ring3Blocks = [];     // { x, z, w, d, h }
  let built = false;

  // Tight concentric avenues (14-20 m wide) & 12 radial spokes
  const RING2_RADII = [275, 365, 465, 575, 695, 825, 960];
  const SPOKE_COUNT = 12;
  const CORRIDOR_MARGIN = 4.4; // Strictly >= 4.0 m clearance
  const PARCEL_MARGIN = 4.5;

  function isClearOfRing1(x, z, blockR) {
    for (const p of ring1Parcels) {
      if (p.shape === "circle" || p.shape === "star5") {
        if (Math.hypot(x - p.x, z - p.z) < p.r + blockR + PARCEL_MARGIN) return false;
      } else {
        const hw = p.w * 0.5 + blockR + PARCEL_MARGIN;
        const hd = p.d * 0.5 + blockR + PARCEL_MARGIN;
        if (Math.abs(x - p.x) < hw && Math.abs(z - p.z) < hd) return false;
      }
    }
    // Preserve GC-01 canyon approach & foreground corridor cleanly
    if (Math.abs(x) < 46 + blockR && z > -78 - blockR && z < 218 + blockR) {
      return false;
    }
    for (const c of C.transitCorridors) {
      if (c.stratum === "S1" || c.stratum === "S2") continue;
      const minD = c.widthM * 0.5 + blockR + CORRIDOR_MARGIN;
      for (let i = 1; i < c.points.length; i++) {
        const a = c.points[i - 1];
        const b = c.points[i];
        if (pointSegDist2D(x, z, a[0], a[2], b[0], b[2]) < minD) return false;
      }
    }
    for (const sb of C.skybridges) {
      if (pointSegDist2D(x, z, sb.a[0], sb.a[2], sb.b[0], sb.b[2]) < sb.widthM * 0.5 + blockR + 4.0) {
        return false;
      }
    }
    for (const l of C.liftShafts) {
      if (Math.hypot(x - l.x, z - l.z) < blockR + 7.5) return false;
    }
    return true;
  }

  function isClearOfRing2(x, z, blockR) {
    // Allow tight 6-9 m side-street / alley separation between neighboring blocks!
    for (let i = ring2Blocks.length - 1; i >= 0; i--) {
      const o = ring2Blocks[i];
      const oR = Math.hypot(o.w, o.d) * 0.5;
      if (Math.hypot(x - o.x, z - o.z) < blockR + oR + 3.2) return false;
    }
    return true;
  }

  // Organic district height modulation (Commercial Core, Industrial North, Elite West, Old City East)
  function districtProfile(angleRad, r) {
    const radialDecay = Math.max(0.42, 1.0 - (r - 220) / 1150);
    // Cluster peaks in 4 architectural quadrants
    const commercial = Math.pow(Math.max(0, Math.sin(angleRad)), 2) * 0.35;         // South flanking Grand Canyon
    const industrial = Math.pow(Math.max(0, -Math.sin(angleRad)), 2) * 0.25;        // North industrial sector
    const eastWest = Math.pow(Math.abs(Math.cos(angleRad)), 2) * 0.22;              // East/West mid-city clusters
    return radialDecay * (0.85 + commercial + industrial + eastWest);
  }

  function buildFabric(K) {
    if (built) return;
    built = true;

    const rng = makeRng(19270808);
    const { PAL, addBox, addCyl, addTaper, addBeam } = K;

    // 1. Extended S3 drivable ground disk (r = 1,080 m) + outer horizon ground (r = 2,650 m)
    addCyl(CX, -2.0, CZ, 1080, 1.82, PAL.slate, 0.72);
    addCyl(CX, -2.4, CZ, 2650, 2.0, PAL.darkStone, 0.62);

    // 2. Ring 2 Concentric Avenues & 12 Radial Spokes (visual ribbons at y = -0.10)
    for (const r of RING2_RADII) {
      ring2Roads.push({ kind: "ring", r });
      const segs = Math.max(48, Math.round(r / 12));
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * TAU;
        const a1 = ((i + 1) / segs) * TAU;
        const x0 = CX + Math.cos(a0) * r, z0 = CZ + Math.sin(a0) * r;
        const x1 = CX + Math.cos(a1) * r, z1 = CZ + Math.sin(a1) * r;
        if (Math.abs((x0 + x1) * 0.5) < 42 && (z0 + z1) * 0.5 > -65 && (z0 + z1) * 0.5 < 195) continue;
        addBeam([x0, -0.10, z0], [x1, -0.10, z1], 15.0, 0.22, PAL.roadDeck, 0.88);
      }
    }
    for (let k = 0; k < SPOKE_COUNT; k++) {
      const a = (k / SPOKE_COUNT) * TAU;
      ring2Roads.push({ kind: "spoke", angle: a, r0: 215, r1: 980 });
      const rStart = Math.abs(Math.sin(a) - 1.0) < 0.12 ? 465 : 215;
      const x0 = CX + Math.cos(a) * rStart, z0 = CZ + Math.sin(a) * rStart;
      const x1 = CX + Math.cos(a) * 980, z1 = CZ + Math.sin(a) * 980;
      addBeam([x0, -0.08, z0], [x1, -0.08, z1], 16.0, 0.24, PAL.roadDeck, 0.9);
    }

    // 3. Ring 2 Dense Wall-to-Wall 3-Layer City Blocks (r = 215 m -> 980 m)
    const tones = [PAL.limestone, PAL.concrete, PAL.darkStone, PAL.slate, PAL.paleStone, PAL.bronze];
    const bands = [
      { rIn: 220, rOut: 264, subRings: 1, stepM: 34 },
      { rIn: 286, rOut: 354, subRings: 2, stepM: 36 },
      { rIn: 376, rOut: 454, subRings: 2, stepM: 38 },
      { rIn: 476, rOut: 564, subRings: 2, stepM: 42 },
      { rIn: 586, rOut: 684, subRings: 2, stepM: 46 },
      { rIn: 706, rOut: 814, subRings: 2, stepM: 52 },
      { rIn: 836, rOut: 950, subRings: 2, stepM: 58 },
    ];

    let blockIdx = 0;
    for (const band of bands) {
      const radialSpan = band.rOut - band.rIn;
      for (let sr = 0; sr < band.subRings; sr++) {
        const r = band.subRings === 1
          ? (band.rIn + band.rOut) * 0.5
          : band.rIn + radialSpan * (sr === 0 ? 0.26 : 0.74);
        const circum = TAU * r;
        const count = Math.max(24, Math.floor(circum / band.stepM));
        const dMax = Math.min(34, (radialSpan / band.subRings) * 0.84);

        for (let i = 0; i < count; i++) {
          const a = ((i + (sr % 2) * 0.35) / count) * TAU;
          // Leave clean radial spoke avenues every 30 deg (12 spokes)
          const deg = ((a * 180) / Math.PI) % 30;
          if (deg < 2.2 || deg > 27.8) continue;

          const x = CX + Math.cos(a) * r;
          const z = CZ + Math.sin(a) * r;
          const w = Math.min(38, band.stepM * (0.72 + rng() * 0.14));
          const d = dMax * (0.76 + rng() * 0.18);
          const blockR = Math.hypot(w, d) * 0.5;

          if (!isClearOfRing1(x, z, blockR)) continue;
          if (!isClearOfRing2(x, z, blockR)) continue;

          const distScale = districtProfile(a, r);
          const roll = rng();
          // Layer 1: Perimeter Streetwall (24-65 m) ALWAYS present on every block!
          const wallH = 26 + rng() * 38;
          // Layer 2: Mid-Rise Infill (65-140 m) on ~72% of blocks
          const hasMid = roll > 0.24;
          const midH = hasMid ? 68 + rng() * 72 * distScale : wallH;
          // Layer 3: District Skyscraper Cluster (140-290 m) on ~34% of blocks
          const hasTower = roll > 0.64;
          const towerH = hasTower ? Math.min(290, (145 + rng() * 145) * distScale) : midH;
          const maxH = Math.max(wallH, midH, towerH);

          const col = tones[Math.floor(rng() * tones.length)];
          const rotY = -a + Math.PI * 0.5;

          ring2Blocks.push({ id: `r2_${blockIdx++}`, x, z, w, d, h: maxH, rotY });

          // Sidewalk curb plinth + Layer 1 Perimeter Streetwall (eliminates barren gaps!)
          addBox(x, 0, z, w + 2.4, 0.35, d + 2.4, PAL.concrete, rotY, 0.85);
          addBox(x, 0.35, z, w, wallH, d, PAL.recessGlass, rotY, 0.58);
          addBox(x, wallH, z, w + 0.8, 1.2, d + 0.8, col, rotY, 0.96);

          // Layer 2 Stepped Mid-Rise Infill Slab
          if (hasMid && midH > wallH + 10) {
            addBox(x, wallH + 1.2, z, w * 0.82, midH - wallH - 1.2, d * 0.82, PAL.recessGlass, rotY, 0.58);
            addBox(x, midH, z, w * 0.85, 1.3, d * 0.85, col, rotY, 1.0);
          }

          // Layer 3 District Art Deco Skyscraper Crown
          if (hasTower && towerH > midH + 18) {
            const topW = w * 0.58;
            const topD = d * 0.58;
            addBox(x, midH + 1.3, z, topW, towerH - midH - 1.3, topD, PAL.recessGlass, rotY, 0.58);
            addBox(x, midH + 1.3, z, topW * 1.04, towerH - midH - 1.3, topD * 0.34, col, rotY, 0.96);
            addBox(x, towerH, z, topW * 0.56, Math.min(20, towerH * 0.08), topD * 0.56, PAL.paleStone, rotY, 1.04);
          }
        }
      }
    }

    // 4. Elevated Cross-Avenue Viaducts between neighboring tall Ring 2 blocks
    let bridgeCount = 0;
    for (let i = 0; i < ring2Blocks.length && bridgeCount < 54; i += 7) {
      const a = ring2Blocks[i];
      if (a.h < 95) continue;
      let best = null, bestD = 76;
      for (let j = i + 1; j < Math.min(ring2Blocks.length, i + 45); j++) {
        const b = ring2Blocks[j];
        if (b.h < 95) continue;
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        if (dist > 34 && dist < bestD) {
          bestD = dist;
          best = b;
        }
      }
      if (best) {
        const by = Math.min(a.h, best.h) * (0.38 + (bridgeCount % 3) * 0.14);
        if (by >= 34) {
          addBeam([a.x, by, a.z], [best.x, by, best.z], 4.6, 2.4, PAL.steel, 0.92);
          bridgeCount++;
        }
      }
    }

    // 5. Ring 3 — Dense Endless Horizon Urban Carpet (r = 980 m -> 2,400 m)
    //    Continuous low-rise carpet + clustered mega-towers + industrial smokestacks (3x-4x density!)
    const horizonRings = [
      { r: 1030, count: 92,  hMin: 55,  hMax: 270, wBase: 54 },
      { r: 1160, count: 104, hMin: 60,  hMax: 300, wBase: 60 },
      { r: 1310, count: 112, hMin: 65,  hMax: 330, wBase: 66 },
      { r: 1480, count: 120, hMin: 70,  hMax: 360, wBase: 72 },
      { r: 1670, count: 126, hMin: 75,  hMax: 380, wBase: 78 },
      { r: 1880, count: 132, hMin: 80,  hMax: 400, wBase: 84 },
      { r: 2110, count: 136, hMin: 80,  hMax: 410, wBase: 92 },
      { r: 2350, count: 136, hMin: 75,  hMax: 380, wBase: 98 },
    ];

    for (let ri = 0; ri < horizonRings.length; ri++) {
      const hr = horizonRings[ri];
      for (let k = 0; k < hr.count; k++) {
        const a = ((k + (rng() - 0.5) * 0.35) / hr.count) * TAU;
        const r = hr.r + (rng() - 0.5) * 48;
        const x = CX + Math.cos(a) * r;
        const z = CZ + Math.sin(a) * r;
        const w = hr.wBase * (0.78 + rng() * 0.45);
        const d = hr.wBase * (0.72 + rng() * 0.42);
        const cluster = 0.65 + 0.55 * Math.pow(Math.sin(a * 3.0 + ri * 0.7) * 0.5 + 0.5, 1.6);
        const h = (hr.hMin + rng() * (hr.hMax - hr.hMin)) * cluster;
        const col = tones[Math.floor(rng() * tones.length)];
        const rotY = -a;

        ring3Blocks.push({ x, z, w, d, h });

        if (rng() < 0.10) {
          // Industrial factory slab + twin smokestacks
          addBox(x, 0, z, w, h * 0.36, d, PAL.darkStone, rotY, 0.80);
          addTaper(x, h * 0.36, z, 5.8, h * 0.64, PAL.iron, 0.88);
        } else {
          // Continuous urban carpet base + stepped skyscraper silhouette
          const t1 = h * 0.68;
          addBox(x, 0, z, w, t1, d, PAL.recessGlass, rotY, 0.58);
          addBox(x, t1, z, w * 0.62, h - t1, d * 0.62, col, rotY, 0.92);
        }
      }
    }
  }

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
    ring2MaxRadius: 1080,
    buildFabric,
    getRing2Blocks: () => ring2Blocks,
    getRing2Roads: () => ring2Roads,
    validateClearances,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

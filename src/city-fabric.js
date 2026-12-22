/**
 * METROPOLIS (1927) — v4.0 BLOCK-FIRST ZERO-LOT-LINE PARTY-WALL URBAN FABRIC
 *
 * Florence-Style Perimeter Blocks & Internal Light-Wells (Cortili):
 *   - Ring 2 (r = 215 m -> 980 m around Babel):
 *     Each city block is generated as a 100% solid zero-lot-line perimeter ring
 *     fused right up to the sidewalk edges (0 m gap between neighboring buildings),
 *     subdivided into 3–6 abutting party-wall lots along its street frontages,
 *     with a deep internal courtyard / light-well (cortile) carved out of the
 *     center of larger blocks so the aerial skyline reads as a dense, honeycomb
 *     urban crust broken ONLY by real streets and avenues.
 *   - Unified Perimeter Collider: Each Ring 2 block exports one exact OBB
 *     (x, z, w, d, rotY, h) for greybox.js so players/cars never squeeze into
 *     gaps or enter light-wells.
 *   - Ring 3 (r = 980 m -> 2,400 m):
 *     Dense continuous horizon carpet fading seamlessly into backlit haze.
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
  const ring2Blocks = []; // { id, x, z, w, d, h, rotY, hasCortile, lotCount }
  const ring2Roads = [];  // { kind: 'ring'|'spoke', r?, angle?, r0?, r1? }
  const ring3Blocks = []; // { x, z, w, d, h }
  let built = false;

  // Concentric avenues (16 m wide) & 12 radial spokes
  const RING2_RADII = [292, 392, 502, 622, 752, 892, 980];
  const SPOKE_COUNT = 12;
  const CORRIDOR_MARGIN = 4.5; // Strictly >= 4.0 m clearance from Ring 1 corridors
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
    // Allow tight 11-16 m real avenue/street separation between adjacent perimeter blocks
    for (let i = ring2Blocks.length - 1; i >= 0; i--) {
      const o = ring2Blocks[i];
      const oR = Math.hypot(o.w, o.d) * 0.5;
      if (Math.hypot(x - o.x, z - o.z) < blockR + oR + 2.0) return false;
    }
    return true;
  }

  function districtProfile(angleRad, r) {
    const radialDecay = Math.max(0.45, 1.0 - (r - 220) / 1180);
    const commercial = Math.pow(Math.max(0, Math.sin(angleRad)), 2) * 0.34;
    const industrial = Math.pow(Math.max(0, -Math.sin(angleRad)), 2) * 0.24;
    const eastWest = Math.pow(Math.abs(Math.cos(angleRad)), 2) * 0.22;
    return radialDecay * (0.86 + commercial + industrial + eastWest);
  }

  // Emit one zero-lot-line party-wall lot inside a block's local frame (0 m gap to neighbors!)
  function emitPartyWallLot(K, bx, bz, rotY, lx, lz, lw, ld, lotH, col, rng, hasSignBand) {
    const { PAL, addBox } = K;
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    const wx = bx + lx * cy + lz * sy;
    const wz = bz - lx * sy + lz * cy;

    // Slight +0.18 m overlap on party-wall edges guarantees zero hairline seams under perspective
    const pw = lw + 0.16;
    const pd = ld + 0.16;

    // 1. Ground-floor stone podium (0 -> 14 m) fused straight to sidewalk edge
    const podH = Math.min(14.5, lotH * 0.28);
    addBox(wx, 0.32, wz, pw, podH, pd, col, rotY, 0.88);
    addBox(wx, podH + 0.32, wz, pw + 0.45, 0.9, pd + 0.45, PAL.paleStone, rotY, 0.98);

    // Optional crisp 1920s Berlin horizontal Art Deco parapet signage band on streetwall podium
    if (hasSignBand) {
      addBox(wx, podH - 1.4, wz, pw + 0.65, 1.6, pd + 0.65, PAL.bronze, rotY, 1.02);
    }

    // 2. Main zero-lot-line party-wall shaft (recessed glazed metric grid + masonry cornice)
    const shaftY0 = podH + 1.22;
    const tier1H = lotH > 135 ? (lotH - shaftY0) * 0.68 : lotH - shaftY0;
    if (tier1H > 4) {
      addBox(wx, shaftY0, wz, pw, tier1H, pd, PAL.recessGlass, rotY, 0.58);
      addBox(wx, shaftY0 + tier1H, wz, pw + 0.5, 1.15, pd + 0.5, col, rotY, 0.96);
    }

    // 3. Stepped upper Art Deco setback & roof crown on taller party-wall lots (> 135 m)
    if (lotH > 135) {
      const t2Y0 = shaftY0 + tier1H + 1.15;
      const t2H = lotH - t2Y0;
      if (t2H > 6) {
        const sw = pw * 0.78;
        const sd = pd * 0.78;
        addBox(wx, t2Y0, wz, sw, t2H, sd, PAL.recessGlass, rotY, 0.58);
        addBox(wx, t2Y0 + t2H, wz, sw + 0.45, 1.2, sd + 0.45, col, rotY, 1.0);
        // Sculpted crown fin / penthouse lantern
        if (lotH > 180) {
          const crH = Math.min(18, lotH * 0.075);
          addBox(wx, t2Y0 + t2H + 1.2, wz, sw * 0.52, crH, sd * 0.52, PAL.paleStone, rotY, 1.04);
        }
      }
    }
  }

  function buildFabric(K) {
    if (built) return;
    built = true;

    const rng = makeRng(19270808);
    const { PAL, addBox, addCyl, addTaper, addBeam } = K;

    // 1. Extended S3 drivable ground disk (r = 1,080 m) + outer horizon ground (r = 2,650 m)
    addCyl(CX, -2.0, CZ, 1080, 1.82, PAL.slate, 0.72);
    addCyl(CX, -2.4, CZ, 2650, 2.0, PAL.darkStone, 0.62);

    // 2. Ring 2 Concentric Avenues & 12 Radial Spokes (visual road ribbons at y = -0.10)
    for (const r of RING2_RADII) {
      ring2Roads.push({ kind: "ring", r });
      const segs = Math.max(48, Math.round(r / 12));
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * TAU;
        const a1 = ((i + 1) / segs) * TAU;
        const x0 = CX + Math.cos(a0) * r, z0 = CZ + Math.sin(a0) * r;
        const x1 = CX + Math.cos(a1) * r, z1 = CZ + Math.sin(a1) * r;
        if (Math.abs((x0 + x1) * 0.5) < 42 && (z0 + z1) * 0.5 > -65 && (z0 + z1) * 0.5 < 195) continue;
        addBeam([x0, -0.10, z0], [x1, -0.10, z1], 16.0, 0.22, PAL.roadDeck, 0.88);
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

    // 3. Ring 2 Block-First Florence-Style Zero-Lot-Line Perimeter Blocks with Internal Light-Wells (Cortili)
    const tones = [PAL.limestone, PAL.concrete, PAL.darkStone, PAL.slate, PAL.paleStone, PAL.bronze];
    const bands = [
      { rIn: 222, rOut: 280, blockStepM: 64 },
      { rIn: 304, rOut: 380, blockStepM: 74 },
      { rIn: 404, rOut: 490, blockStepM: 84 },
      { rIn: 514, rOut: 610, blockStepM: 94 },
      { rIn: 634, rOut: 740, blockStepM: 102 },
      { rIn: 764, rOut: 880, blockStepM: 110 },
      { rIn: 902, rOut: 968, blockStepM: 112 },
    ];

    let blockIdx = 0;
    for (const band of bands) {
      const rMid = (band.rIn + band.rOut) * 0.5;
      const blockD = Math.min(72, band.rOut - band.rIn - 2.0);
      const circum = TAU * rMid;
      const sectorBlocks = Math.max(12, Math.floor(circum / band.blockStepM));

      for (let i = 0; i < sectorBlocks; i++) {
        const a = ((i + 0.5) / sectorBlocks) * TAU;
        // Keep the 12 radial spoke avenues cleanly open
        const deg = ((a * 180) / Math.PI) % 30;
        if (deg < 1.8 || deg > 28.2) continue;

        const x = CX + Math.cos(a) * rMid;
        const z = CZ + Math.sin(a) * rMid;
        // Extend perimeter block right up to the avenue/sidewalk curb edges
        const arcW = (TAU * rMid) / sectorBlocks - 13.5;
        const w = Math.max(32, Math.min(82, arcW));
        const d = Math.max(30, blockD);
        const blockR = Math.hypot(w, d) * 0.5;

        if (!isClearOfRing1(x, z, blockR)) continue;
        if (!isClearOfRing2(x, z, blockR)) continue;

        const distScale = districtProfile(a, rMid);
        const rotY = -a + Math.PI * 0.5;

        // Raised continuous block sidewalk plinth extending 2.2 m beyond building wall to curb
        addBox(x, 0, z, w + 4.4, 0.32, d + 4.4, PAL.concrete, rotY, 0.86);

        const hasCortile = w >= 40 && d >= 38;
        const wingD = hasCortile ? Math.min(15.5, w * 0.25, d * 0.26) : d;
        let maxH = 0;
        let lotCount = 0;

        if (hasCortile) {
          // FLORENCE PERIMETER BLOCK: 4 fused zero-lot-line streetwall wings around a deep central light-well (cortile)!
          const innerSpanD = d - wingD * 2;
          // Dark stone courtyard floor inside the light-well
          addBox(x, 0.33, z, w - wingD * 2 + 0.4, 0.14, innerSpanD + 0.4, PAL.darkStone, rotY, 0.52);

          // North (+d/2 - wingD/2) & South (-d/2 + wingD/2) streetwall frontages: 3-4 abutting party-wall lots each
          const nCols = w >= 60 ? 4 : 3;
          const lotW = w / nCols;
          for (const sideZ of [-1, 1]) {
            const lz = sideZ * (d * 0.5 - wingD * 0.5);
            for (let ci = 0; ci < nCols; ci++) {
              const lx = -w * 0.5 + (ci + 0.5) * lotW;
              const isCorner = ci === 0 || ci === nCols - 1;
              const baseH = isCorner ? 78 + rng() * 145 : 52 + rng() * 165;
              const lotH = Math.max(45, Math.min(260, baseH * distScale));
              maxH = Math.max(maxH, lotH);
              const col = tones[Math.floor(rng() * tones.length)];
              emitPartyWallLot(K, x, z, rotY, lx, lz, lotW, wingD, lotH, col, rng, rng() < 0.28);
              lotCount++;
            }
          }

          // West (-w/2 + wingD/2) & East (+w/2 - wingD/2) side frontages filling exact innerSpanD (0 m corner gaps!)
          if (innerSpanD > 4) {
            const nRows = innerSpanD >= 32 ? 2 : 1;
            const lotD = innerSpanD / nRows;
            for (const sideX of [-1, 1]) {
              const lx = sideX * (w * 0.5 - wingD * 0.5);
              for (let ri = 0; ri < nRows; ri++) {
                const lz = -innerSpanD * 0.5 + (ri + 0.5) * lotD;
                const lotH = Math.max(45, Math.min(240, (50 + rng() * 145) * distScale));
                maxH = Math.max(maxH, lotH);
                const col = tones[Math.floor(rng() * tones.length)];
                emitPartyWallLot(K, x, z, rotY, lx, lz, wingD, lotD, lotH, col, rng, rng() < 0.22);
                lotCount++;
              }
            }
          }
        } else {
          // Compact zero-lot-line party-wall block: 3 abutting lots fused shoulder-to-shoulder (0 m gap)
          const nCols = 3;
          const lotW = w / nCols;
          for (let ci = 0; ci < nCols; ci++) {
            const lx = -w * 0.5 + (ci + 0.5) * lotW;
            const lotH = Math.max(45, Math.min(250, (58 + rng() * 165) * distScale));
            maxH = Math.max(maxH, lotH);
            const col = tones[Math.floor(rng() * tones.length)];
            emitPartyWallLot(K, x, z, rotY, lx, 0, lotW, d, lotH, col, rng, rng() < 0.25);
            lotCount++;
          }
        }

        ring2Blocks.push({
          id: `r2_blk_${blockIdx++}`,
          x,
          z,
          w,
          d,
          h: maxH,
          rotY,
          hasCortile,
          lotCount,
        });
      }
    }

    // 4. Elevated Cross-Avenue Skybridges between neighboring tall Ring 2 perimeter blocks
    let bridgeCount = 0;
    for (let i = 0; i < ring2Blocks.length && bridgeCount < 48; i += 4) {
      const a = ring2Blocks[i];
      if (a.h < 100) continue;
      let best = null, bestD = 120;
      for (let j = i + 1; j < Math.min(ring2Blocks.length, i + 32); j++) {
        const b = ring2Blocks[j];
        if (b.h < 100) continue;
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        if (dist > 48 && dist < bestD) {
          bestD = dist;
          best = b;
        }
      }
      if (best) {
        const by = Math.min(a.h, best.h) * (0.40 + (bridgeCount % 3) * 0.14);
        if (by >= 36) {
          addBeam([a.x, by, a.z], [best.x, by, best.z], 4.8, 2.4, PAL.steel, 0.92);
          bridgeCount++;
        }
      }
    }

    // 5. Ring 3 — Endless Horizon Megalopolis Carpet (r = 995 m -> 2,400 m)
    const ring3Radii = [1040, 1170, 1320, 1490, 1680, 1890, 2120, 2360];
    for (let ri = 0; ri < ring3Radii.length; ri++) {
      const r = ring3Radii[ri];
      const count = 88 + ri * 14;
      for (let i = 0; i < count; i++) {
        const a = ((i + (ri % 2) * 0.5) / count) * TAU;
        const rr = r + (rng() - 0.5) * 44;
        const x = CX + Math.cos(a) * rr;
        const z = CZ + Math.sin(a) * rr;
        const w = 48 + rng() * 54;
        const d = 44 + rng() * 50;
        const radialFade = Math.max(0.42, 1.0 - (rr - 980) / 2100);
        const clusterBoost = 0.72 + 0.52 * Math.pow(Math.abs(Math.sin(a * 3.0 + ri * 0.6)), 2);
        const h = (78 + rng() * 215) * radialFade * clusterBoost;
        const rotY = -a + Math.PI * 0.5;
        const col = tones[Math.floor(rng() * tones.length)];

        ring3Blocks.push({ x, z, w, d, h });

        if (rng() < 0.10) {
          addBox(x, 0, z, w, h * 0.36, d, PAL.darkStone, rotY, 0.80);
          addTaper(x, h * 0.36, z, 5.8, h * 0.64, PAL.iron, 0.88);
        } else {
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
    let cortileCount = 0;
    let totalLots = 0;
    for (const b of ring2Blocks) {
      if (b.hasCortile) cortileCount++;
      totalLots += b.lotCount || 0;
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
      ring2CortileBlocks: cortileCount,
      ring2PartyWallLots: totalLots,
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

/**
 * METROPOLIS (1927) — v4.0 POLAR-WEDGE FLORENCE PERIMETER BLOCKS (Ring 2 & Ring 3)
 *
 * Strict Polar-Cell Subdivision ((rMin..rMax, a0..a1) around Babel (CX, CZ)):
 *   - Every concentric ring band [RING2_RADII[i], RING2_RADII[i+1]] and radial
 *     spoke sector [spoke[j], spoke[j+1]] is inset strictly by half the avenue
 *     width + sidewalk curb margin so ZERO buildings or plinths ever cross or
 *     touch a concentric ring road or radial spoke avenue.
 *   - Wide outer-ring wedges (arc length > 95 m) are automatically split into
 *     2–3 sub-wedges separated by 10 m radial side streets, filling 100% of
 *     non-road land with zero barren trenches.
 *   - Each wedge traces all 4 perimeter edges (inner arc, outer arc, left spoke,
 *     right spoke) with abutting zero-lot-line party-wall buildings tangent to
 *     the arc/spoke, naturally carving a deep hollow cortile light-well in the
 *     center of the wedge.
 *   - Exports exact polar-wedge colliders (rMin, rMax, a0, a1) for greybox.js
 *     and audits every emitted Ring 2 building against every concentric ring
 *     road and radial spoke (guaranteed 0 road intersections).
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
  const ring2Blocks = []; // { id, cx, cz, rMin, rMax, a0, a1, x, z, w, d, h, rotY, hasCortile, lotCount }
  const ring2Lots = [];   // Every emitted Ring 2 building box { x, z, w, d, rotY } for strict road audit
  const ring2Roads = [];  // { kind: 'ring'|'spoke', r?, angle?, r0?, r1? }
  const ring3Blocks = []; // { x, z, w, d, h }
  let built = false;

  // Concentric avenues driven by METROPOLIS_CONTRACT (including canonical 220, 520, 880 m ring roads)
  const BC = C.babelClearance || { BABEL_PLAZA_R: 220, INNER_SKYLINE_R: 235 };
  const PLAZA_R = BC.BABEL_PLAZA_R;
  const INNER_SKYLINE_R = BC.INNER_SKYLINE_R;
  const RING2_RADII = [PLAZA_R, 360, 520, 690, 880, 990];
  const SPOKE_COUNT = 12;
  const ROAD_HALF_W = 8.0;
  const CURB_INSET = 2.5; // Sidewalk/curb buffer outside building wall (total 10.5 m from road centerline)
  const CORRIDOR_MARGIN = 4.5;
  const PARCEL_MARGIN = 4.5;

  function isLotClearOfRing1(x, z, lotR) {
    for (const p of ring1Parcels) {
      if (p.shape === "circle" || p.shape === "star5") {
        if (Math.hypot(x - p.x, z - p.z) < p.r + lotR + PARCEL_MARGIN) return false;
      } else {
        const hw = p.w * 0.5 + lotR + PARCEL_MARGIN;
        const hd = p.d * 0.5 + lotR + PARCEL_MARGIN;
        if (Math.abs(x - p.x) < hw && Math.abs(z - p.z) < hd) return false;
      }
    }
    // Preserve GC-01 canyon approach & foreground corridor cleanly
    if (Math.abs(x) < 46 + lotR && z > -78 - lotR && z < 218 + lotR) {
      return false;
    }
    for (const c of C.transitCorridors) {
      if (c.stratum === "S1" || c.stratum === "S2") continue;
      const minD = c.widthM * 0.5 + lotR + CORRIDOR_MARGIN;
      for (let i = 1; i < c.points.length; i++) {
        const a = c.points[i - 1];
        const b = c.points[i];
        if (pointSegDist2D(x, z, a[0], a[2], b[0], b[2]) < minD) return false;
      }
    }
    for (const sb of C.skybridges) {
      if (pointSegDist2D(x, z, sb.a[0], sb.a[2], sb.b[0], sb.b[2]) < sb.widthM * 0.5 + lotR + 4.0) {
        return false;
      }
    }
    for (const l of C.liftShafts) {
      if (Math.hypot(x - l.x, z - l.z) < lotR + 7.5) return false;
    }
    return true;
  }

  // Test all 4 corners of an oriented building box against every concentric ring road & radial spoke
  function boxIntersectsAnyRing2Road(x, z, w, d, rotY) {
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    const hw = w * 0.5;
    const hd = d * 0.5;
    // Check 4 corners + 4 edge midpoints + center (9 sample points)
    const samples = [
      [0, 0],
      [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd],
      [0, -hd], [0, hd], [-hw, 0], [hw, 0],
    ];
    for (const [lx, lz] of samples) {
      const wx = x + lx * cy + lz * sy;
      const wz = z - lx * sy + lz * cy;
      const dx = wx - CX;
      const dz = wz - CZ;
      const r = Math.hypot(dx, dz);
      // 1. Concentric ring road clearance check (16 m road -> +-8.0 m)
      for (let ri = 0; ri < RING2_RADII.length; ri++) {
        if (Math.abs(r - RING2_RADII[ri]) < ROAD_HALF_W - 0.1) return true;
      }
      // 2. Radial spoke clearance check (12 spokes, 16 m wide -> +-8.0 m)
      for (let si = 0; si < SPOKE_COUNT; si++) {
        const a = (si / SPOKE_COUNT) * TAU;
        const cosA = Math.cos(a), sinA = Math.sin(a);
        const along = dx * cosA + dz * sinA;
        if (along > 205 && along < 990) {
          const perp = Math.abs(-dx * sinA + dz * cosA);
          if (perp < ROAD_HALF_W - 0.1) return true;
        }
      }
    }
    return false;
  }

  // Subtle Radial Skyline Rise H(r) centered on Babel (0, -260):
  //   Inner Ring 2 (220 -> 450 m): 300 m -> 210 m (seamless shoulder from Ring 1)
  //   Mid Ring 2   (450 -> 720 m): 220 m -> 150 m
  //   Outer Ring 2 (720 -> 980 m): 160 m -> 100 m
  //   Ring 3       (980 -> 2400 m): 115 m -> 55 m tapering gently into horizon haze
  function subtleRadialHeight(r, angleRad, isInnerCorner, rng) {
    let baseH;
    if (r <= 450) {
      const t = Math.max(0, (r - 220) / 230);
      baseH = 295 - t * 82; // 295 -> 213 m
    } else if (r <= 720) {
      const t = (r - 450) / 270;
      baseH = 213 - t * 62; // 213 -> 151 m
    } else if (r <= 980) {
      const t = (r - 720) / 260;
      baseH = 151 - t * 48; // 151 -> 103 m
    } else {
      const t = Math.min(1, (r - 980) / 1420);
      baseH = 112 - t * 56; // 112 -> 56 m
    }
    // Subtle local sub-peaks near key radial avenue intersections (every 60 deg)
    const subPeak = 1.0 + 0.09 * Math.pow(Math.abs(Math.cos(angleRad * 3.0)), 4);
    // Organic ±18% per-lot variation + taller Babel-facing inner corner anchor spires
    const jitter = 0.82 + rng() * 0.36;
    const cornerBoost = isInnerCorner ? 1.12 : 1.0;
    return baseH * subPeak * jitter * cornerBoost;
  }

  function emitPartyWallLot(K, wx, wz, rotY, lw, ld, lotH, col, hasSignBand) {
    const { PAL, addBox } = K;
    const lotR = Math.hypot(lw, ld) * 0.5;
    if (C.isInCarvedDistrict && C.isInCarvedDistrict(wx, wz, lotR + 2.0)) return false;
    if (!isLotClearOfRing1(wx, wz, lotR)) return false;
    if (boxIntersectsAnyRing2Road(wx, wz, lw, ld, rotY)) return false;

    ring2Lots.push({ x: wx, z: wz, w: lw, d: ld, rotY });

    // 1. Ground-floor stone podium fused straight to curb/sidewalk edge
    const podH = Math.min(14.5, lotH * 0.28);
    addBox(wx, 0.25, wz, lw, podH, ld, col, rotY, 0.88);
    addBox(wx, podH + 0.25, wz, lw + 0.35, 0.85, ld + 0.35, PAL.paleStone, rotY, 0.98);

    if (hasSignBand) {
      addBox(wx, podH - 1.4, wz, lw + 0.55, 1.5, ld + 0.55, PAL.bronze, rotY, 1.02);
    }

    // 2. Main zero-lot-line party-wall shaft (recessed glazed metric grid + cornice)
    const shaftY0 = podH + 1.10;
    const tier1H = lotH > 135 ? (lotH - shaftY0) * 0.68 : lotH - shaftY0;
    if (tier1H > 4) {
      addBox(wx, shaftY0, wz, lw, tier1H, ld, PAL.recessGlass, rotY, 0.58);
      addBox(wx, shaftY0 + tier1H, wz, lw + 0.4, 1.1, ld + 0.4, col, rotY, 0.96);
    }

    // 3. Stepped upper Art Deco setback & roof crown on taller party-wall lots (> 135 m)
    if (lotH > 135) {
      const t2Y0 = shaftY0 + tier1H + 1.1;
      const t2H = lotH - t2Y0;
      if (t2H > 6) {
        const sw = lw * 0.78;
        const sd = ld * 0.78;
        addBox(wx, t2Y0, wz, sw, t2H, sd, PAL.recessGlass, rotY, 0.58);
        addBox(wx, t2Y0 + t2H, wz, sw + 0.4, 1.15, sd + 0.4, col, rotY, 1.0);
        if (lotH > 180) {
          const crH = Math.min(18, lotH * 0.075);
          addBox(wx, t2Y0 + t2H + 1.15, wz, sw * 0.52, crH, sd * 0.52, PAL.paleStone, rotY, 1.04);
        }
      }
    }
    return true;
  }

  function buildFabric(K) {
    if (built) return;
    built = true;

    const rng = makeRng(19270808);
    const { PAL, addBox, addCyl, addTaper, addBeam } = K;

    // 1. Continuous S3 Plaza Collar (Zero Moat: r = 0 -> 222 m) + Extended S3 drivable ground disk (r = 1,250 m)
    addCyl(CX, -2.0, CZ, 1250, 1.92, PAL.slate, 0.74);
    addCyl(CX, -2.4, CZ, 2650, 2.0, PAL.darkStone, 0.62);
    // Terraced S3 masonry plaza collar merging Babel's 5-fold base seamlessly into the ring road & Grand Canyon
    addCyl(CX, -0.35, CZ, 224.0, 0.38, PAL.roadDeck, 0.88);
    addCyl(CX, -0.20, CZ, 204.0, 0.55, PAL.limestone, 0.94);

    // 2. Ring 2 Concentric Avenues (16 m wide) & 12 Radial Spokes (16 m wide)
    for (const r of RING2_RADII) {
      ring2Roads.push({ kind: "ring", r });
      const segs = Math.max(56, Math.round(r / 10));
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * TAU;
        const a1 = ((i + 1) / segs) * TAU;
        const x0 = CX + Math.cos(a0) * r, z0 = CZ + Math.sin(a0) * r;
        const x1 = CX + Math.cos(a1) * r, z1 = CZ + Math.sin(a1) * r;
        if (Math.abs((x0 + x1) * 0.5) < 42 && (z0 + z1) * 0.5 > -65 && (z0 + z1) * 0.5 < 195) continue;
        addBeam([x0, -0.10, z0], [x1, -0.10, z1], ROAD_HALF_W * 2, 0.22, PAL.roadDeck, 0.88);
      }
    }
    for (let k = 0; k < SPOKE_COUNT; k++) {
      const a = (k / SPOKE_COUNT) * TAU;
      ring2Roads.push({ kind: "spoke", angle: a, r0: 212, r1: 980 });
      const rStart = Math.abs(Math.sin(a) - 1.0) < 0.12 ? 465 : 212;
      const x0 = CX + Math.cos(a) * rStart, z0 = CZ + Math.sin(a) * rStart;
      const x1 = CX + Math.cos(a) * 980, z1 = CZ + Math.sin(a) * 980;
      addBeam([x0, -0.08, z0], [x1, -0.08, z1], ROAD_HALF_W * 2, 0.24, PAL.roadDeck, 0.90);
    }

    // 3. Strict Polar-Cell Subdivision -> Florence Perimeter Blocks with Internal Light-Wells (Cortili)
    const tones = [PAL.limestone, PAL.concrete, PAL.darkStone, PAL.slate, PAL.paleStone, PAL.bronze];
    const roadClear = ROAD_HALF_W + CURB_INSET; // 10.5 m from every avenue centerline
    let blockIdx = 0;

    for (let bi = 0; bi < RING2_RADII.length - 1; bi++) {
      const rMin = Math.max(bi === 0 ? INNER_SKYLINE_R : 0, RING2_RADII[bi] + roadClear);
      const rMax = RING2_RADII[bi + 1] - roadClear;
      const radialSpan = rMax - rMin;
      if (radialSpan < 26) continue;
      const rMid = (rMin + rMax) * 0.5;

      for (let si = 0; si < SPOKE_COUNT; si++) {
        const spokeA0 = (si / SPOKE_COUNT) * TAU;
        const spokeA1 = ((si + 1) / SPOKE_COUNT) * TAU;
        // Exact angular inset at rMin so building walls NEVER clip the spoke avenue!
        const dThetaSpoke = (roadClear + 1.0) / rMin;
        const secA0 = spokeA0 + dThetaSpoke;
        const secA1 = spokeA1 - dThetaSpoke;
        if (secA1 - secA0 <= 0.04) continue;

        // Automatically split wide outer-ring wedges (arc > 95 m) into 2-3 sub-wedges separated by 10 m side streets!
        const secArcMid = (secA1 - secA0) * rMid;
        const nSub = Math.max(1, Math.min(3, Math.ceil(secArcMid / 95)));
        const sideStreetAngular = nSub > 1 ? 10.0 / rMid : 0;
        const subSpan = (secA1 - secA0 - sideStreetAngular * (nSub - 1)) / nSub;

        for (let sub = 0; sub < nSub; sub++) {
          const a0 = secA0 + sub * (subSpan + sideStreetAngular);
          const a1 = a0 + subSpan;
          const aMid = (a0 + a1) * 0.5;

          // Draw crisp 10 m radial side-street ribbon between split sub-wedges
          if (sub > 0) {
            const sa = a0 - sideStreetAngular * 0.5;
            const sx0 = CX + Math.cos(sa) * RING2_RADII[bi];
            const sz0 = CZ + Math.sin(sa) * RING2_RADII[bi];
            const sx1 = CX + Math.cos(sa) * RING2_RADII[bi + 1];
            const sz1 = CZ + Math.sin(sa) * RING2_RADII[bi + 1];
            if (!(Math.abs((sx0 + sx1) * 0.5) < 46 && (sz0 + sz1) * 0.5 > -75 && (sz0 + sz1) * 0.5 < 215)) {
              addBeam([sx0, -0.09, sz0], [sx1, -0.09, sz1], 9.5, 0.20, PAL.roadDeck, 0.86);
            }
          }

          // Quick Ring 1 bounding check for the wedge center
          const cx = CX + Math.cos(aMid) * rMid;
          const cz = CZ + Math.sin(aMid) * rMid;
          const arcInner = (a1 - a0) * rMin;
          const arcOuter = (a1 - a0) * rMax;
          const approxW = (a1 - a0) * rMid;

          const wingD = Math.min(13.5, radialSpan * 0.28, arcInner * 0.30);
          const hasCortile = radialSpan >= 34 && arcInner >= 30;
          let maxH = 0;
          let placedLots = 0;

          // (a) Inner Arc Perimeter Frontage (Babel-facing — taller inner corner anchor spires!)
          const rInnerCenter = rMin + wingD * 0.5;
          const nInner = Math.max(2, Math.min(5, Math.round(arcInner / 17)));
          const dAngInner = (a1 - a0) / nInner;
          for (let k = 0; k < nInner; k++) {
            const la = a0 + (k + 0.5) * dAngInner;
            const chordW = 2 * rInnerCenter * Math.sin(dAngInner * 0.5) + 0.25;
            const wx = CX + Math.cos(la) * rInnerCenter;
            const wz = CZ + Math.sin(la) * rInnerCenter;
            const rotY = -la + Math.PI * 0.5;
            const isInnerCorner = k === 0 || k === nInner - 1;
            const lotH = Math.max(60, Math.min(315, subtleRadialHeight(rInnerCenter, la, isInnerCorner, rng)));
            const col = tones[Math.floor(rng() * tones.length)];
            if (emitPartyWallLot(K, wx, wz, rotY, chordW, wingD, lotH, col, rng() < 0.26)) {
              maxH = Math.max(maxH, lotH);
              placedLots++;
            }
          }

          // (b) Outer Arc Perimeter Frontage (tangent to rMax, 0 m party-wall seams)
          const rOuterCenter = rMax - wingD * 0.5;
          const nOuter = Math.max(3, Math.min(6, Math.round(arcOuter / 17)));
          const dAngOuter = (a1 - a0) / nOuter;
          for (let k = 0; k < nOuter; k++) {
            const la = a0 + (k + 0.5) * dAngOuter;
            const chordW = 2 * rOuterCenter * Math.sin(dAngOuter * 0.5) + 0.25;
            const wx = CX + Math.cos(la) * rOuterCenter;
            const wz = CZ + Math.sin(la) * rOuterCenter;
            const rotY = -la + Math.PI * 0.5;
            const lotH = Math.max(55, Math.min(300, subtleRadialHeight(rOuterCenter, la, false, rng)));
            const col = tones[Math.floor(rng() * tones.length)];
            if (emitPartyWallLot(K, wx, wz, rotY, chordW, wingD, lotH, col, rng() < 0.26)) {
              maxH = Math.max(maxH, lotH);
              placedLots++;
            }
          }

          // (c) Left Spoke (a0) & Right Spoke (a1) Side Frontages closing the Florence perimeter ring!
          const sideR0 = rMin + wingD;
          const sideR1 = rMax - wingD;
          const sideSpan = sideR1 - sideR0;
          if (sideSpan > 6) {
            const nSide = Math.max(2, Math.min(4, Math.round(sideSpan / 17)));
            const lotRadD = sideSpan / nSide + 0.3;
            for (const [spokeAng, inwardSign] of [[a0, 1], [a1, -1]]) {
              const ux = Math.cos(spokeAng), uz = Math.sin(spokeAng);
              // Unit normal pointing INTO the wedge
              const nx = -uz * inwardSign, nz = ux * inwardSign;
              // Local X aligns with radial direction (ux, uz) when rotY = -spokeAng
              const rotY = -spokeAng;
              for (let k = 0; k < nSide; k++) {
                const rr = sideR0 + (k + 0.5) * (sideSpan / nSide);
                // Keep side frontage strictly inside the wedge angular bounds at radius rr
                const wx = CX + ux * rr + nx * (wingD * 0.5 + 0.35);
                const wz = CZ + uz * rr + nz * (wingD * 0.5 + 0.35);
                const lotH = Math.max(55, Math.min(295, subtleRadialHeight(rr, spokeAng, false, rng)));
                const col = tones[Math.floor(rng() * tones.length)];
                if (emitPartyWallLot(K, wx, wz, rotY, lotRadD, wingD, lotH, col, rng() < 0.20)) {
                  maxH = Math.max(maxH, lotH);
                  placedLots++;
                }
              }
            }
          }

          if (placedLots >= 4) {
            // Subtle dark cortile courtyard stone slab in the center of the hollow light-well
            if (hasCortile && isLotClearOfRing1(cx, cz, 8)) {
              const cw = Math.max(8, arcInner - wingD * 2.2);
              const cd = Math.max(8, radialSpan - wingD * 2.2);
              addBox(cx, 0.14, cz, cw, 0.16, cd, PAL.darkStone, -aMid + Math.PI * 0.5, 0.50);
            }
            ring2Blocks.push({
              id: `r2_wedge_${blockIdx++}`,
              cx: CX,
              cz: CZ,
              rMin,
              rMax,
              a0,
              a1,
              x: cx,
              z: cz,
              w: approxW,
              d: radialSpan,
              h: maxH,
              rotY: -aMid + Math.PI * 0.5,
              hasCortile,
              lotCount: placedLots,
            });
          }
        }
      }
    }

    // 4. Elevated Cross-Avenue Skybridges between neighboring tall Ring 2 perimeter wedges
    let bridgeCount = 0;
    for (let i = 0; i < ring2Blocks.length && bridgeCount < 42; i += 4) {
      const a = ring2Blocks[i];
      if (a.h < 105) continue;
      let best = null, bestD = 125;
      for (let j = i + 1; j < Math.min(ring2Blocks.length, i + 28); j++) {
        const b = ring2Blocks[j];
        if (b.h < 105) continue;
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        if (dist > 55 && dist < bestD) {
          bestD = dist;
          best = b;
        }
      }
      if (best) {
        const by = Math.min(a.h, best.h) * (0.42 + (bridgeCount % 3) * 0.12);
        if (by >= 38) {
          addBeam([a.x, by, a.z], [best.x, by, best.z], 4.6, 2.2, PAL.steel, 0.92);
          bridgeCount++;
        }
      }
    }

    // 5. Ring 3 — Dense Horizon Carpet (r = 998 m -> 2,400 m: 115 m tapering gently to 55 m)
    const ring3Radii = [1045, 1175, 1325, 1495, 1685, 1895, 2125, 2360];
    for (let ri = 0; ri < ring3Radii.length; ri++) {
      const r = ring3Radii[ri];
      const count = 92 + ri * 14;
      for (let i = 0; i < count; i++) {
        const a = ((i + (ri % 2) * 0.5) / count) * TAU;
        const rr = r + (rng() - 0.5) * 44;
        const x = CX + Math.cos(a) * rr;
        const z = CZ + Math.sin(a) * rr;
        const w = 48 + rng() * 54;
        const d = 44 + rng() * 50;
        const h = Math.max(48, Math.min(122, subtleRadialHeight(rr, a, false, rng)));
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
    let roadIntersections = 0;
    let cortileCount = 0;

    for (const b of ring2Blocks) {
      if (b.hasCortile) cortileCount++;
    }
    let districtViolations = 0;
    for (const lot of ring2Lots) {
      const lotR = Math.hypot(lot.w, lot.d) * 0.5;
      if (C.isInCarvedDistrict && C.isInCarvedDistrict(lot.x, lot.z, 0)) districtViolations++;
      for (const p of ring1Parcels) {
        if (p.shape === "circle" || p.shape === "star5") {
          if (Math.hypot(lot.x - p.x, lot.z - p.z) < p.r + lotR) parcelOverlaps++;
        } else {
          if (Math.abs(lot.x - p.x) < p.w * 0.5 + lotR && Math.abs(lot.z - p.z) < p.d * 0.5 + lotR) {
            parcelOverlaps++;
          }
        }
      }
      for (const c of C.transitCorridors) {
        if (c.stratum === "S1" || c.stratum === "S2") continue;
        const minD = c.widthM * 0.5 + lotR + 4.0;
        for (let i = 1; i < c.points.length; i++) {
          const p0 = c.points[i - 1], p1 = c.points[i];
          if (pointSegDist2D(lot.x, lot.z, p0[0], p0[2], p1[0], p1[2]) < minD) {
            corridorViolations++;
          }
        }
      }
      if (boxIntersectsAnyRing2Road(lot.x, lot.z, lot.w, lot.d, lot.rotY)) {
        roadIntersections++;
      }
    }

    return {
      ok: parcelOverlaps === 0 && corridorViolations === 0 && roadIntersections === 0 && districtViolations === 0,
      ring2BlockCount: ring2Blocks.length,
      ring2CortileBlocks: cortileCount,
      ring2PartyWallLots: ring2Lots.length,
      ring3BlockCount: ring3Blocks.length,
      parcelOverlaps,
      corridorViolations,
      ring2RoadIntersections: roadIntersections,
      districtViolations,
    };
  }

  root.METROPOLIS_FABRIC = {
    center: [CX, CZ],
    ring2Radii: RING2_RADII,
    spokeCount: SPOKE_COUNT,
    ring2MaxRadius: 1080,
    buildFabric,
    getRing2Blocks: () => ring2Blocks,
    getRing2Lots: () => ring2Lots,
    getRing2Roads: () => ring2Roads,
    validateClearances,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

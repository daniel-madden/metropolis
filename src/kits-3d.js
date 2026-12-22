/**
 * METROPOLIS (1927) — v4.0 3D MODULAR KITS & ZERO-GC INSTANCING PIPELINE (Step 4)
 *
 * Pre-allocated typed-array instance pools (Uint32Array cursors, zero per-frame GC)
 * rendering the entire 3D architectural city in <= 5 WebGL 2 instanced draw calls.
 * Reads 100% of coordinates, parcels, strata, corridors, skybridges, lifts, and
 * 20 interior portals from globalThis.METROPOLIS_CONTRACT (src/world-contract.js).
 *
 * Pure 3D architecture with neutral directional + hemisphere + cavity shading.
 * Zero fog, zero searchlights, zero film shaders, zero vehicles/audio.
 */
(function (root) {
  "use strict";

  const C = root.METROPOLIS_CONTRACT;
  if (!C) {
    throw new Error("METROPOLIS_CONTRACT is required before kits-3d.js");
  }

  // ---------------------------------------------------------------------------
  // NEUTRAL 1927 ARCHITECTURAL PALETTE (Stone, Concrete, Bronze, Recessed Glass)
  // ---------------------------------------------------------------------------
  const PAL = Object.freeze({
    limestone: [0.76, 0.74, 0.69],
    paleStone: [0.84, 0.82, 0.77],
    concrete: [0.58, 0.60, 0.61],
    darkStone: [0.34, 0.36, 0.39],
    slate: [0.26, 0.29, 0.33],
    bronze: [0.46, 0.41, 0.35],
    iron: [0.30, 0.32, 0.35],
    steel: [0.52, 0.56, 0.60],
    recessGlass: [0.16, 0.20, 0.25],
    warmSand: [0.72, 0.66, 0.56],
    timber: [0.42, 0.34, 0.26],
    industrial: [0.56, 0.44, 0.38],
    dynamo: [0.70, 0.54, 0.40],
    tenement: [0.48, 0.47, 0.54],
    catacomb: [0.42, 0.39, 0.36],
    roadDeck: [0.64, 0.60, 0.52],
    railSteel: [0.50, 0.58, 0.66],
    portalTrim: [0.78, 0.68, 0.46],
  });

  // ---------------------------------------------------------------------------
  // UNIT PRIMITIVE MESH GENERATORS (Verified Outward CCW Winding)
  // ---------------------------------------------------------------------------
  function pushTri(arr, p0, p1, p2) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    arr.push(
      p0[0], p0[1], p0[2], nx, ny, nz,
      p1[0], p1[1], p1[2], nx, ny, nz,
      p2[0], p2[1], p2[2], nx, ny, nz
    );
  }

  function pushQuad(arr, p0, p1, p2, p3) {
    pushTri(arr, p0, p1, p2);
    pushTri(arr, p0, p2, p3);
  }

  function makeUnitBox() {
    const a = [];
    const h = 0.5;
    pushQuad(a, [-h, h, h], [h, h, h], [h, h, -h], [-h, h, -h]);     // +Y
    pushQuad(a, [-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]); // -Y
    pushQuad(a, [-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]);     // +Z
    pushQuad(a, [h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]); // -Z
    pushQuad(a, [h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]);     // +X
    pushQuad(a, [-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]); // -X
    return new Float32Array(a);
  }

  function makeUnitCylinder(rBot, rTop, segs) {
    const a = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b0 = [c0 * rBot, -0.5, s0 * rBot];
      const b1 = [c1 * rBot, -0.5, s1 * rBot];
      const t1 = [c1 * rTop, 0.5, s1 * rTop];
      const t0 = [c0 * rTop, 0.5, s0 * rTop];
      pushQuad(a, b1, b0, t0, t1);
      pushTri(a, [0, 0.5, 0], t1, t0);
      pushTri(a, [0, -0.5, 0], b0, b1);
    }
    return new Float32Array(a);
  }

  function makeUnitStar5() {
    const a = [];
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 0.5 : 0.22;
      pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
    }
    for (let i = 0; i < 10; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % 10];
      pushQuad(a, [p1[0], -0.5, p1[1]], [p0[0], -0.5, p0[1]], [p0[0], 0.5, p0[1]], [p1[0], 0.5, p1[1]]);
      pushTri(a, [0, 0.5, 0], [p1[0], 0.5, p1[1]], [p0[0], 0.5, p0[1]]);
      pushTri(a, [0, -0.5, 0], [p0[0], -0.5, p0[1]], [p1[0], -0.5, p1[1]]);
    }
    return new Float32Array(a);
  }

  function makeUnitGable() {
    // Triangular prism pitched roof: ridge runs along Z, width along X
    const a = [];
    const h = 0.5;
    const fl = [-h, -h, h], fr = [h, -h, h], ft = [0, h, h];
    const bl = [-h, -h, -h], br = [h, -h, -h], bt = [0, h, -h];
    pushTri(a, fl, fr, ft);           // +Z gable
    pushTri(a, br, bl, bt);           // -Z gable
    pushQuad(a, fl, ft, bt, bl);      // -X slope
    pushQuad(a, fr, br, bt, ft);      // +X slope
    pushQuad(a, bl, br, fr, fl);      // -Y bottom
    return new Float32Array(a);
  }

  // ---------------------------------------------------------------------------
  // ZERO-GC PRE-ALLOCATED INSTANCE POOLS (Uint32Array Cursors)
  // ---------------------------------------------------------------------------
  const KIND_BOX = 0;
  const KIND_CYL = 1;
  const KIND_TAPER = 2;
  const KIND_STAR5 = 3;
  const KIND_GABLE = 4;
  const NUM_KINDS = 5;
  const FLOATS_PER_INST = 12; // pos(3) + scale(3) + rot(2: yaw, pitch) + col(4: r,g,b,cavity)

  const CAPACITIES = [90000, 8000, 4000, 64, 512];
  const cursors = new Uint32Array(NUM_KINDS);
  const pools = CAPACITIES.map((cap) => new Float32Array(cap * FLOATS_PER_INST));

  function pushInst(kind, x, y, z, sx, sy, sz, yaw, pitch, col, cavity = 1.0) {
    const idx = cursors[kind];
    if (idx >= CAPACITIES[kind]) return;
    cursors[kind] = idx + 1;
    const buf = pools[kind];
    const o = idx * FLOATS_PER_INST;
    buf[o] = x;
    buf[o + 1] = y;
    buf[o + 2] = z;
    buf[o + 3] = sx;
    buf[o + 4] = sy;
    buf[o + 5] = sz;
    buf[o + 6] = yaw;
    buf[o + 7] = pitch;
    buf[o + 8] = col[0];
    buf[o + 9] = col[1];
    buf[o + 10] = col[2];
    buf[o + 11] = cavity;
  }

  function addBox(cx, y0, cz, w, h, d, col, yaw = 0, cavity = 1.0) {
    if (w <= 0 || h <= 0 || d <= 0) return;
    pushInst(KIND_BOX, cx, y0 + h * 0.5, cz, w, h, d, yaw, 0, col, cavity);
  }

  function addCyl(cx, y0, cz, r, h, col, cavity = 1.0) {
    if (r <= 0 || h <= 0) return;
    pushInst(KIND_CYL, cx, y0 + h * 0.5, cz, r * 2, h, r * 2, 0, 0, col, cavity);
  }

  function addTaper(cx, y0, cz, r, h, col, cavity = 1.0) {
    if (r <= 0 || h <= 0) return;
    pushInst(KIND_TAPER, cx, y0 + h * 0.5, cz, r * 2, h, r * 2, 0, 0, col, cavity);
  }

  function addStar(cx, y0, cz, outerR, h, col, cavity = 1.0) {
    if (outerR <= 0 || h <= 0) return;
    pushInst(KIND_STAR5, cx, y0 + h * 0.5, cz, outerR * 2, h, outerR * 2, 0, 0, col, cavity);
  }

  function addGable(cx, y0, cz, w, h, d, col, yaw = 0, cavity = 1.0) {
    if (w <= 0 || h <= 0 || d <= 0) return;
    pushInst(KIND_GABLE, cx, y0 + h * 0.5, cz, w, h, d, yaw, 0, col, cavity);
  }

  function addBeam(p0, p1, w, h, col, cavity = 1.0) {
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const horiz = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const pitch = -Math.atan2(dy, horiz);
    pushInst(
      KIND_BOX,
      (p0[0] + p1[0]) * 0.5,
      (p0[1] + p1[1]) * 0.5,
      (p0[2] + p1[2]) * 0.5,
      w,
      h,
      len,
      yaw,
      pitch,
      col,
      cavity
    );
  }

  // ---------------------------------------------------------------------------
  // PROCEDURAL 1927 ART DECO / EXPRESSIONIST TOWER KIT (S3–S5 PARCELS)
  // ---------------------------------------------------------------------------
  function buildArtDecoTower(p) {
    const isGlass = p.style === "glass";
    const isFin = p.style === "fin";
    const isShops = p.style === "shops";
    const isGrid = p.style === "grid";

    const mainCol = isGlass
      ? PAL.slate
      : isFin
        ? PAL.darkStone
        : isShops
          ? PAL.bronze
          : isGrid
            ? PAL.concrete
            : p.style === "court"
              ? PAL.paleStone
              : PAL.limestone;
    const trimCol = isFin || isGlass ? PAL.limestone : PAL.paleStone;
    const plinthCol = PAL.darkStone;

    const totalH = p.roofY;
    const plinthH = Math.min(22, Math.max(10, p.baseY + 12));

    // 1. Heavy battered plinth base + entrance cornice
    addBox(p.x, 0, p.z, p.w + 0.8, plinthH, p.d + 0.8, plinthCol, 0, 0.86);
    addBox(p.x, plinthH, p.z, p.w + 1.6, 1.4, p.d + 1.6, trimCol, 0, 1.02);

    // 2. Deep stepped ziggurat setback tiers (4 tiers on tall canyon towers > 260 m)
    const tierDefs =
      totalH > 260
        ? [
            [plinthH + 1.4, totalH * 0.56, 1.0],
            [totalH * 0.56, totalH * 0.76, 0.88],
            [totalH * 0.76, totalH * 0.90, 0.74],
            [totalH * 0.90, totalH, 0.56],
          ]
        : totalH > 160
          ? [
              [plinthH + 1.4, totalH * 0.68, 1.0],
              [totalH * 0.68, totalH * 0.88, 0.84],
              [totalH * 0.88, totalH, 0.68],
            ]
          : [
              [plinthH + 1.4, totalH * 0.78, 1.0],
              [totalH * 0.78, totalH, 0.82],
            ];

    for (let ti = 0; ti < tierDefs.length; ti++) {
      const [y0, y1, scl] = tierDefs[ti];
      const th = y1 - y0;
      if (th <= 2) continue;
      const tw = p.w * scl;
      const td = p.d * scl;

      // Recessed dark glazed core (creates real modeled depth behind mullions!)
      addBox(p.x, y0, p.z, tw - 0.85, th, td - 0.85, PAL.recessGlass, 0, 0.60);

      // Corner structural masonry piers
      const cp = Math.min(2.2, tw * 0.12, td * 0.12);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(
            p.x + sx * (tw * 0.5 - cp * 0.5),
            y0,
            p.z + sz * (td * 0.5 - cp * 0.5),
            cp,
            th,
            cp,
            mainCol,
            0,
            0.96
          );
        }
      }

      // True human-scale vertical pilasters / mullions (~2.2-3.0 m bay rhythm)
      const baySpacing = isGlass ? 2.2 : isFin ? 2.6 : 3.0;
      const nx = Math.max(3, Math.floor((tw - cp * 2) / baySpacing));
      const nz = Math.max(3, Math.floor((td - cp * 2) / baySpacing));
      const pilW = isFin ? 0.82 : isGlass ? 0.36 : 0.56;
      const pilD = isFin ? 1.35 : isGlass ? 0.60 : 0.85;

      for (let i = 1; i < nx; i++) {
        const lx = p.x - tw * 0.5 + cp + ((tw - cp * 2) * i) / nx;
        addBox(lx, y0, p.z + td * 0.5 - pilD * 0.25, pilW, th, pilD, mainCol, 0, 0.98);
        addBox(lx, y0, p.z - td * 0.5 + pilD * 0.25, pilW, th, pilD, mainCol, 0, 0.98);
      }
      for (let i = 1; i < nz; i++) {
        const lz = p.z - td * 0.5 + cp + ((td - cp * 2) * i) / nz;
        addBox(p.x + tw * 0.5 - pilD * 0.25, y0, lz, pilD, th, pilW, mainCol, 0, 0.98);
        addBox(p.x - tw * 0.5 + pilD * 0.25, y0, lz, pilD, th, pilW, mainCol, 0, 0.98);
      }

      // True 4.2 m floor-to-floor spandrel band rhythm (60-100 story skyscraper scale!)
      const floorStep = 4.2;
      for (let fy = y0 + floorStep; fy < y1 - 1.6; fy += floorStep) {
        addBox(p.x, fy, p.z, tw + 0.12, 1.05, td + 0.12, mainCol, 0, 0.90);
      }

      // Setback cornice ledge
      addBox(p.x, y1 - 1.2, p.z, tw + 1.1, 1.2, td + 1.1, trimCol, 0, 1.04);

      // Projecting commercial shop canopies on lower tier for 'shops' style
      if (isShops && ti === 0) {
        const canopyY = Math.min(y0 + 14, y1 - 4);
        addBox(p.x, canopyY, p.z, tw + 2.4, 1.1, td + 2.4, PAL.bronze, 0, 0.95);
      }
    }

    // Subtle vertical Art Deco marquee signage (UTAMOH) on East UTAMOH Commercial Block
    if (p.id === "east_sign") {
      const signX = p.x - p.w * 0.5 - 1.35;
      const signZ = p.z + p.d * 0.34;
      const signY0 = 84;
      const signH = 68;
      // Vertical bronze backing fin + luminous cream marquee spine + 6 horizontal letter plates (U-T-A-M-O-H)
      addBox(signX, signY0, signZ, 2.2, signH, 1.4, PAL.bronze, 0, 0.96);
      addBox(signX - 0.95, signY0 + 2, signZ, 0.45, signH - 4, 2.6, PAL.portalTrim, 0, 1.08);
      for (let li = 0; li < 6; li++) {
        const ly = signY0 + 6 + li * 9.8;
        addBox(signX - 1.25, ly, signZ, 0.35, 6.2, 2.0, PAL.paleStone, 0, 1.12);
      }
    }

    // 3. Roof parapet + Art Deco crown fins
    const topTier = tierDefs[tierDefs.length - 1];
    const topW = p.w * topTier[2];
    const topD = p.d * topTier[2];
    const parH = 2.8;
    addBox(p.x, totalH, p.z + topD * 0.5 - 0.5, topW, parH, 1.0, trimCol, 0, 1.0);
    addBox(p.x, totalH, p.z - topD * 0.5 + 0.5, topW, parH, 1.0, trimCol, 0, 1.0);
    addBox(p.x + topW * 0.5 - 0.5, totalH, p.z, 1.0, parH, topD, trimCol, 0, 1.0);
    addBox(p.x - topW * 0.5 + 0.5, totalH, p.z, 1.0, parH, topD, trimCol, 0, 1.0);

    if (totalH > 260) {
      // Stepped crown lantern / mechanical penthouse + vertical fins
      const finH = Math.min(18, totalH * 0.045);
      addBox(p.x, totalH, p.z, topW * 0.45, finH * 0.65, topD * 0.45, mainCol, 0, 0.95);
      addBox(p.x, totalH, p.z, topW * 0.85, finH, 1.2, trimCol, 0, 1.05);
      addBox(p.x, totalH, p.z, 1.2, finH, topD * 0.85, trimCol, 0, 1.05);
    }
  }

  // ---------------------------------------------------------------------------
  // SUBTERRANEAN STRATA KITS (S2 MACHINE HALLS & S1 WORKERS' CITY / CATACOMBS)
  // ---------------------------------------------------------------------------
  function buildSubterraneanHall(p) {
    const h = p.roofY - p.baseY;

    if (p.id === "workers_city") {
      // Stratum I: 12-block brutalist tenement ring around central Alarm Gong plaza
      addBox(p.x, p.baseY - 1.2, p.z, p.w, 1.2, p.d, PAL.tenement, 0, 0.72);
      addBox(p.x, p.roofY, p.z, p.w + 8, 1.8, p.d + 8, PAL.darkStone, 0, 0.55);

      // 12 uniform tenement monoliths (4 west, 4 east, 2 north, 2 south) leaving central plaza clear
      const bw = 15, bd = 16, bh = h - 1.5;
      const slots = [
        [-44, -32], [-44, -10], [-44, 12], [-44, 34],
        [44, -32],  [44, -10],  [44, 12],  [44, 34],
        [-18, -36], [18, -36],
        [-22, 38],  [22, 38],
      ];
      for (const [ox, oz] of slots) {
        const bx = p.x + ox, bz = p.z + oz;
        addBox(bx, p.baseY, bz, bw - 0.6, bh, bd - 0.6, PAL.recessGlass, 0, 0.55);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            addBox(bx + sx * (bw * 0.5 - 1.1), p.baseY, bz + sz * (bd * 0.5 - 1.1), 2.2, bh, 2.2, PAL.tenement, 0, 0.9);
          }
        }
        for (let fy = p.baseY + 4.5; fy < p.roofY - 1; fy += 4.5) {
          addBox(bx, fy, bz, bw, 1.1, bd, PAL.tenement, 0, 0.88);
        }
      }
      // Central bronze Alarm Gong plinth & frame
      addCyl(p.x, p.baseY, p.z, 6.5, 1.6, PAL.concrete, 0.9);
      addBox(p.x - 2.6, p.baseY + 1.6, p.z, 0.9, 7.5, 0.9, PAL.bronze, 0, 1.0);
      addBox(p.x + 2.6, p.baseY + 1.6, p.z, 0.9, 7.5, 0.9, PAL.bronze, 0, 1.0);
      addBox(p.x, p.baseY + 8.6, p.z, 6.4, 0.9, 1.1, PAL.bronze, 0, 1.0);
      addCyl(p.x, p.baseY + 4.2, p.z, 2.1, 0.45, PAL.portalTrim, 1.08);
      return;
    }

    if (p.id === "catacombs") {
      // Stratum I: Ancient rock-cut limestone vaults & columns
      addBox(p.x, p.baseY - 1.2, p.z, p.w, 1.2, p.d, PAL.catacomb, 0, 0.72);
      addBox(p.x, p.roofY, p.z, p.w, 1.6, p.d, PAL.catacomb, 0, 0.52);
      for (let ix = -2; ix <= 2; ix++) {
        for (let iz = -2; iz <= 2; iz++) {
          if (Math.abs(ix) <= 1 && Math.abs(iz) <= 1) continue;
          const cx = p.x + ix * 10.5;
          const cz = p.z + iz * 9.0;
          addCyl(cx, p.baseY, cz, 1.35, h, PAL.catacomb, 0.85);
          addBox(cx, p.roofY - 2.4, cz, 3.8, 2.4, 3.8, PAL.catacomb, 0, 0.78);
        }
      }
      // Maria's central stone pulpit plinth
      addBox(p.x, p.baseY, p.z - 8, 8.0, 2.2, 5.0, PAL.warmSand, 0, 0.95);
      return;
    }

    // Stratum II Machine Halls (shift_exchange, m_machine, clock_hall, rotwang_lab, heart_gantry)
    addBox(p.x, p.baseY - 1.2, p.z, p.w, 1.2, p.d, PAL.industrial, 0, 0.74);
    addBox(p.x, p.roofY, p.z, p.w, 1.6, p.d, PAL.darkStone, 0, 0.55);

    // Ribbed industrial portal arches spaced along the hall length
    const archCount = Math.max(3, Math.floor(p.d / 10));
    for (let i = 0; i <= archCount; i++) {
      const az = p.z - p.d * 0.5 + 2.0 + ((p.d - 4.0) * i) / archCount;
      // Left & right ribbed stanchions + overhead gantry tie-beam
      addBox(p.x - p.w * 0.5 + 1.4, p.baseY, az, 2.4, h, 1.8, PAL.iron, 0, 0.9);
      addBox(p.x + p.w * 0.5 - 1.4, p.baseY, az, 2.4, h, 1.8, PAL.iron, 0, 0.9);
      addBox(p.x, p.roofY - 2.2, az, p.w - 2.0, 2.0, 1.6, PAL.steel, 0, 0.86);
      // Haunch braces
      addBeam([p.x - p.w * 0.5 + 2.4, p.roofY - 7.5, az], [p.x - p.w * 0.5 + 8.0, p.roofY - 2.0, az], 1.1, 1.1, PAL.bronze, 0.9);
      addBeam([p.x + p.w * 0.5 - 2.4, p.roofY - 7.5, az], [p.x + p.w * 0.5 - 8.0, p.roofY - 2.0, az], 1.1, 1.1, PAL.bronze, 0.9);
    }

    // Hall-specific industrial machinery silhouettes
    if (p.id === "m_machine") {
      // Moloch central furnace maw & twin flywheel drums
      addBox(p.x, p.baseY, p.z - 12, 16, h * 0.78, 10, PAL.darkStone, 0, 0.85);
      addBox(p.x, p.baseY + 2, p.z - 6.8, 7.5, 8.5, 1.5, PAL.bronze, 0, 0.7);
      addCyl(p.x - 14, p.baseY + 2, p.z - 6, 4.5, 12, PAL.iron, 0.95);
      addCyl(p.x + 14, p.baseY + 2, p.z - 6, 4.5, 12, PAL.iron, 0.95);
    } else if (p.id === "clock_hall") {
      // Monumental Ten-Hour Clock dial monolith
      addBox(p.x, p.baseY, p.z - 10, 10, 16, 4.0, PAL.darkStone, 0, 0.92);
      addCyl(p.x, p.baseY + 7.5, p.z - 7.8, 3.8, 1.2, PAL.portalTrim, 1.05);
    } else if (p.id === "heart_gantry") {
      // Elevated steel catwalk gantry along the Z axis
      addBox(p.x, p.baseY + 5.5, p.z, 5.2, 0.8, p.d - 4, PAL.steel, 0, 0.96);
    }
  }

  // ---------------------------------------------------------------------------
  // STRATA SLABS, CORRIDORS, VIADUCT PIERS, SKYBRIDGES, LIFTS & 20 PORTALS
  // ---------------------------------------------------------------------------
  function buildInfrastructure() {
    const b = C.scale.bounds;
    const spanZ = b.maxZ - b.minZ;
    const midZ = (b.minZ + b.maxZ) * 0.5;

    // 1. S3 street slab (0 m) split cleanly around the central depressed rail trench
    const trench = C.transitCorridors.find((c) => c.id === "canyon_trench_rail_loop");
    const trenchHalfW = trench ? trench.widthM * 0.5 + 1.0 : 5.0;
    const trenchY = trench ? trench.points[0][1] : -4.0;
    const westW = -trenchHalfW - b.minX;
    const eastW = b.maxX - trenchHalfW;

    addBox(b.minX + westW * 0.5, -1.6, midZ, westW, 1.6, spanZ, PAL.slate, 0, 0.72);
    addBox(trenchHalfW + eastW * 0.5, -1.6, midZ, eastW, 1.6, spanZ, PAL.slate, 0, 0.72);
    addBox(0, trenchY - 1.6, midZ, trenchHalfW * 2, 1.6, spanZ, PAL.darkStone, 0, 0.58);
    // Retaining curb walls along canyon rail trench
    addBox(-trenchHalfW, trenchY, midZ, 0.9, -trenchY + 0.5, spanZ, PAL.concrete, 0, 0.88);
    addBox(trenchHalfW, trenchY, midZ, 0.9, -trenchY + 0.5, spanZ, PAL.concrete, 0, 0.88);

    // 2. S2 & S1 continuous subterranean datum floor slabs (placed below deepest chamber baseY so -48 m Heart Machine is never bisected!)
    for (const sid of ["S2", "S1"]) {
      const st = C.strata.find((s) => s.id === sid);
      const subs = C.parcels.filter((p) => p.stratum === sid);
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, minBaseY = st.datumY;
      for (const p of subs) {
        const rx = p.shape === "rect" ? p.w * 0.5 : p.r;
        const rz = p.shape === "rect" ? p.d * 0.5 : p.r;
        minX = Math.min(minX, p.x - rx - 16);
        maxX = Math.max(maxX, p.x + rx + 16);
        minZ = Math.min(minZ, p.z - rz - 16);
        maxZ = Math.max(maxZ, p.z + rz + 16);
        minBaseY = Math.min(minBaseY, p.baseY);
      }
      addBox((minX + maxX) * 0.5, minBaseY - 1.6, (minZ + maxZ) * 0.5, maxX - minX, 1.6, maxZ - minZ, PAL.darkStone, 0, 0.65);
    }

    // 3. All 7 Transit Corridors + Structural Viaduct Piers (preserving S3 road clearances!)
    for (const c of C.transitCorridors) {
      const col = c.kind === "road" ? PAL.roadDeck : c.kind === "rail" ? PAL.railSteel : PAL.tenement;
      const thick = c.kind === "road" ? 1.2 : 0.8;
      for (let i = 1; i < c.points.length; i++) {
        const p0 = c.points[i - 1];
        const p1 = c.points[i];
        const deckMid = [
          (p0[0] + p1[0]) * 0.5,
          (p0[1] + p1[1]) * 0.5 - thick * 0.5,
          (p0[2] + p1[2]) * 0.5,
        ];
        addBeam([p0[0], p0[1] - thick * 0.5, p0[2]], [p1[0], p1[1] - thick * 0.5, p1[2]], c.widthM, thick, col, 0.94);

        // Low side parapets on elevated road/rail decks
        if (p0[1] >= 12 || c.id === "babel_ring_road") {
          const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
          const len = Math.hypot(dx, dz) || 1;
          const nx = (-dz / len) * (c.widthM * 0.5 - 0.35);
          const nz = (dx / len) * (c.widthM * 0.5 - 0.35);
          for (const s of [-1, 1]) {
            addBeam(
              [p0[0] + nx * s, p0[1] + 0.5, p0[2] + nz * s],
              [p1[0] + nx * s, p1[1] + 0.5, p1[2] + nz * s],
              0.65,
              1.0,
              PAL.paleStone,
              1.0
            );
          }
        }

        // Structural viaduct piers under Babel Ring Road (r=205 m) every 2nd segment
        if (c.id === "babel_ring_road" && i % 2 === 0) {
          addBox(deckMid[0], 0, deckMid[2], 3.4, p0[1] - thick, 3.4, PAL.concrete, 0, 0.85);
          // Arch collar capital
          addBox(deckMid[0], p0[1] - thick - 4.2, deckMid[2], 6.4, 4.2, 6.4, PAL.limestone, 0, 0.9);
        }

        // Structural steel viaduct trestle towers under Hochbahn vertices (clear of S3 roads)
        if (c.id === "hochbahn_sky_loop" && Math.abs(p0[0]) > 40) {
          addBox(p0[0], 0, p0[2], 2.6, p0[1] - thick, 2.6, PAL.iron, 0, 0.86);
          addBox(p0[0], p0[1] - thick - 5.0, p0[2], 5.6, 5.0, 5.6, PAL.steel, 0, 0.94);
        }
      }
    }

    // 4. All 9 Parcel-Anchored Skybridges (Truss Girders + Socketed Abutments + A-Frame Piers)
    for (const sb of C.skybridges) {
      const isRail = sb.kind === "rail";
      const isViewing = sb.kind === "viewing";
      const deckCol = isRail ? PAL.bronze : isViewing ? PAL.paleStone : PAL.concrete;
      const trussCol = isRail ? PAL.steel : PAL.limestone;

      const a = sb.a, bPt = sb.b;
      const dx = bPt[0] - a[0], dz = bPt[2] - a[2];
      const spanLen = Math.hypot(dx, dz) || 1;
      const ux = dx / spanLen, uz = dz / spanLen;
      const nx = -uz, nz = ux;

      // Extend deck cleanly into both parent abutments/parcels (never protruding past pier backs!)
      const socketExt = sb.id === "stadium_gardens_link" ? 1.1 : 1.8;
      const aExt = [a[0] - ux * socketExt, a[1] - 0.7, a[2] - uz * socketExt];
      const bExt = [bPt[0] + ux * socketExt, bPt[1] - 0.7, bPt[2] + uz * socketExt];
      addBeam(aExt, bExt, sb.widthM, 1.4, deckCol, 0.94);

      // Socketed masonry abutment collars at both ends (+ grounded support piers on stadium_gardens_link)
      const yaw = Math.atan2(dx, dz);
      for (const endPt of [a, bPt]) {
        if (sb.id === "stadium_gardens_link") {
          addBox(endPt[0], 0, endPt[2], sb.widthM + 1.6, endPt[1] + 2.6, 3.8, PAL.limestone, yaw, 0.94);
        } else {
          addBox(endPt[0], endPt[1] - 2.6, endPt[2], sb.widthM + 1.8, 5.6, 2.4, PAL.limestone, yaw, 0.96);
        }
      }

      // Side truss chords & X-braced lattice diagonals
      const trussH = isViewing ? 1.2 : isRail ? 4.4 : 2.6;
      const halfW = sb.widthM * 0.5 - 0.25;
      const bays = Math.max(3, Math.round(spanLen / 6.5));
      for (const side of [-1, 1]) {
        const ox = nx * halfW * side;
        const oz = nz * halfW * side;
        // Top chord rail
        addBeam(
          [a[0] + ox, a[1] + trussH, a[2] + oz],
          [bPt[0] + ox, bPt[1] + trussH, bPt[2] + oz],
          0.45,
          0.55,
          trussCol,
          1.0
        );
        // Vertical posts + X diagonals
        for (let k = 0; k <= bays; k++) {
          const t = k / bays;
          const px = a[0] + dx * t + ox;
          const pz = a[2] + dz * t + oz;
          addBox(px, a[1], pz, 0.42, trussH, 0.42, trussCol, yaw, 0.96);
          if (k < bays && !isViewing) {
            const t2 = (k + 1) / bays;
            const px2 = a[0] + dx * t2 + ox;
            const pz2 = a[2] + dz * t2 + oz;
            addBeam([px, a[1] + 0.2, pz], [px2, a[1] + trussH - 0.2, pz2], 0.28, 0.28, PAL.iron, 0.9);
            addBeam([px, a[1] + trussH - 0.2, pz], [px2, a[1] + 0.2, pz2], 0.28, 0.28, PAL.iron, 0.9);
          }
        }
      }

      // Iconic paired inclined A-Frame Piers under canyon_aframe_56 straddling the canyon trench
      if (sb.id === "canyon_aframe_56") {
        const midX = (a[0] + bPt[0]) * 0.5;
        const midZ = (a[2] + bPt[2]) * 0.5;
        for (const s of [-1, 1]) {
          addBeam([midX + s * 16.5, 0, midZ], [midX + s * 5.2, a[1] - 1.4, midZ], 1.8, 1.8, PAL.concrete, 0.92);
          addBeam([midX + s * 16.5, 0, midZ + 4.0], [midX + s * 5.2, a[1] - 1.4, midZ + 2.4], 1.6, 1.6, PAL.concrete, 0.92);
        }
        // Horizontal collar tie high above the 5.5 m vehicular clearance envelope
        addBeam([midX - 11.5, 28, midZ + 1.5], [midX + 11.5, 28, midZ + 1.5], 1.4, 1.6, PAL.limestone, 0.95);
      }
    }

    // 5. All 8 Vertical Lift Shafts (Steel Guide Cage + Architectural Landing Pads)
    for (const l of C.liftShafts) {
      const h = l.yMax - l.yMin;
      const half = 2.4;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(l.x + sx * half, l.yMin, l.z + sz * half, 0.65, h, 0.65, PAL.bronze, 0, 0.95);
        }
      }
      // Periodic horizontal cage bracing rings
      for (let ry = l.yMin + 12; ry < l.yMax; ry += 18) {
        addBox(l.x, ry, l.z + half, half * 2, 0.45, 0.45, PAL.iron, 0, 0.9);
        addBox(l.x, ry, l.z - half, half * 2, 0.45, 0.45, PAL.iron, 0, 0.9);
      }
      for (const sy of l.stops) {
        addBox(l.x, sy - 0.6, l.z, 7.2, 0.6, 7.2, PAL.limestone, 0, 0.98);
      }
    }

    // 6. All 20 Canonical Interior Portal Thresholds
    for (const pt of C.portals) {
      if (pt.nonPhysical) continue;
      const [px, py, pz] = pt.pos;
      // Framed bronze & limestone portal architrave (3.6 m wide × 4.6 m tall)
      addBox(px - 1.85, py, pz, 0.75, 4.6, 1.1, PAL.portalTrim, 0, 1.02);
      addBox(px + 1.85, py, pz, 0.75, 4.6, 1.1, PAL.portalTrim, 0, 1.02);
      addBox(px, py + 4.4, pz, 4.8, 0.85, 1.4, PAL.paleStone, 0, 1.05);
      if (py >= -10) {
        addBox(px, py, pz - 0.15, 3.0, 4.3, 0.35, PAL.recessGlass, 0, 0.52);
      }
    }

    // 7. Metric Scale Reference Blocks near GC-02
    for (const rb of C.scale.referenceBlocks || []) {
      addBox(rb.x, rb.y, rb.z, rb.w, rb.h, rb.d, rb.color, 0, 1.05);
    }
  }

  // ---------------------------------------------------------------------------
  // BUILD ALL MODULAR KITS + INVOKE HERO LANDMARK BUILDER
  // ---------------------------------------------------------------------------
  const HERO_IDS = new Set([
    "babel_tower",
    "heart_machine",
    "gothic_cathedral",
    "rotwang_house",
    "club_stadium",
    "eternal_gardens",
    "yoshiwara",
  ]);

  let buildTimeMs = 0;

  function populateAll() {
    const t0 = performance.now();
    cursors.fill(0);

    buildInfrastructure();

    for (const p of C.parcels) {
      if (HERO_IDS.has(p.id)) {
        if (root.METROPOLIS_HERO?.buildHeroParcel) {
          root.METROPOLIS_HERO.buildHeroParcel(p, api);
        }
      } else if (p.stratum === "S1" || p.stratum === "S2") {
        buildSubterraneanHall(p);
      } else {
        buildArtDecoTower(p);
      }
    }

    if (root.METROPOLIS_FABRIC?.buildFabric) {
      root.METROPOLIS_FABRIC.buildFabric(api);
    }

    buildTimeMs = Number((performance.now() - t0).toFixed(2));
  }

  // ---------------------------------------------------------------------------
  // WEBGL 2 INSTANCED SHADER & UPLOAD (<= 5 DRAW CALLS TOTAL)
  // ---------------------------------------------------------------------------
  const INST_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aInstPos;
    layout(location = 3) in vec3 aInstScale;
    layout(location = 4) in vec2 aInstRot;
    layout(location = 5) in vec4 aInstCol;

    uniform mat4 uVP;
    out vec3 vNorm;
    out vec3 vCol;
    out vec3 vWorldPos;
    out float vCavity;

    void main() {
      vec3 p = aPos * aInstScale;
      vec3 n = aNorm / max(aInstScale, vec3(0.0001));

      // Local X pitch, then world Y yaw
      float cp = cos(aInstRot.y), sp = sin(aInstRot.y);
      p = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);
      n = vec3(n.x, n.y * cp - n.z * sp, n.y * sp + n.z * cp);

      float cy = cos(aInstRot.x), sy = sin(aInstRot.x);
      p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
      n = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);

      vec3 worldPos = p + aInstPos;
      vWorldPos = worldPos;
      vNorm = normalize(n);
      vCol = aInstCol.rgb;
      vCavity = aInstCol.a;
      gl_Position = uVP * vec4(worldPos, 1.0);
    }
  `;

  const INST_FS = `#version 300 es
    precision highp float;
    in vec3 vNorm;
    in vec3 vCol;
    in vec3 vWorldPos;
    in float vCavity;
    out vec4 fragColor;

    void main() {
      vec3 n = normalize(vNorm);
      vec3 keyDir = normalize(vec3(0.42, 0.78, 0.46));
      vec3 fillDir = normalize(vec3(-0.55, 0.28, -0.62));
      float key = max(dot(n, keyDir), 0.0);
      float fill = max(dot(n, fillDir), 0.0) * 0.30;
      float hemi = n.y * 0.5 + 0.5;

      // Subtle architectural height gradient + cavity AO (pure neutral shading, no fog/look-dev)
      float hGrad = clamp((vWorldPos.y + 40.0) / 540.0, 0.0, 1.0);
      vec3 skyAmb = mix(vec3(0.20, 0.22, 0.25), vec3(0.40, 0.42, 0.46), hemi);

      // Gentle neutral interior bounce below street level so S1/S2 vaults read cleanly
      float subMask = smoothstep(-4.0, -22.0, vWorldPos.y);
      vec3 subFill = vec3(0.26, 0.24, 0.22) * (0.65 + 0.35 * abs(n.y)) * subMask;

      vec3 lit = vCol * vCavity * (
        skyAmb * (0.85 + 0.20 * hGrad) +
        vec3(0.76, 0.74, 0.70) * key * (1.0 - 0.55 * subMask) +
        vec3(0.26, 0.30, 0.36) * fill +
        subFill
      );
      fragColor = vec4(lit, 1.0);
    }
  `;

  let gpuReady = false;
  let prog = null;
  let uVP = null;
  const vaos = [];
  const meshVertCounts = [];
  let activeDrawCalls = 0;

  function initGL(gl) {
    if (gpuReady) return;
    populateAll();

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(s) || "Instanced shader compile failed");
      }
      return s;
    };

    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, INST_VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, INST_FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || "Instanced program link failed");
    }
    uVP = gl.getUniformLocation(prog, "uVP");

    const unitMeshes = [
      makeUnitBox(),
      makeUnitCylinder(0.5, 0.5, 24),
      makeUnitCylinder(0.5, 0.45, 24),
      makeUnitStar5(),
      makeUnitGable(),
    ];

    activeDrawCalls = 0;
    for (let k = 0; k < NUM_KINDS; k++) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      const meshBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf);
      gl.bufferData(gl.ARRAY_BUFFER, unitMeshes[k], gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

      const instBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      const used = cursors[k];
      gl.bufferData(gl.ARRAY_BUFFER, pools[k].subarray(0, used * FLOATS_PER_INST), gl.STATIC_DRAW);

      const instStride = FLOATS_PER_INST * 4;
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, instStride, 0);
      gl.vertexAttribDivisor(2, 1);

      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 3, gl.FLOAT, false, instStride, 12);
      gl.vertexAttribDivisor(3, 1);

      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 2, gl.FLOAT, false, instStride, 24);
      gl.vertexAttribDivisor(4, 1);

      gl.enableVertexAttribArray(5);
      gl.vertexAttribPointer(5, 4, gl.FLOAT, false, instStride, 32);
      gl.vertexAttribDivisor(5, 1);

      vaos.push(vao);
      meshVertCounts.push(unitMeshes[k].length / 6);
      if (used > 0) activeDrawCalls++;
    }
    gl.bindVertexArray(null);
    gpuReady = true;
  }

  function drawWithProgram(gl, customProg, customUVP, vp) {
    if (!gpuReady) initGL(gl);
    gl.useProgram(customProg);
    gl.uniformMatrix4fv(customUVP, false, vp);
    for (let k = 0; k < NUM_KINDS; k++) {
      const count = cursors[k];
      if (count === 0) continue;
      gl.bindVertexArray(vaos[k]);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, meshVertCounts[k], count);
    }
    gl.bindVertexArray(null);
  }

  function draw(gl, vp) {
    if (!gpuReady) initGL(gl);
    drawWithProgram(gl, prog, uVP, vp);
  }

  function getStats() {
    let totalInstances = 0;
    for (let k = 0; k < NUM_KINDS; k++) totalInstances += cursors[k];
    return {
      totalInstances,
      drawCalls: activeDrawCalls,
      buildTimeMs,
      byKind: {
        box: cursors[KIND_BOX],
        cylinder: cursors[KIND_CYL],
        taper: cursors[KIND_TAPER],
        star5: cursors[KIND_STAR5],
        gable: cursors[KIND_GABLE],
      },
    };
  }

  const api = {
    PAL,
    addBox,
    addCyl,
    addTaper,
    addStar,
    addGable,
    addBeam,
    initGL,
    draw,
    drawWithProgram,
    getStats,
  };

  root.METROPOLIS_KITS = api;
})(typeof globalThis !== "undefined" ? globalThis : window);

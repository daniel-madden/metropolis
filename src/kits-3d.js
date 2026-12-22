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
  const subterraneanColliders = [];

  function buildSubterraneanHall(p) {
    const h = p.roofY - p.baseY;

    if (p.id === "workers_city") {
      // Stratum I: Crushing Brutalist Subterranean Crypt (Workers' City)
      const y0 = p.baseY;   // -97.5 m
      const y1 = p.roofY;   // -74.0 m
      const x0 = p.x, z0 = p.z; // (0, 40)
      const hw = p.w * 0.5, hd = p.d * 0.5; // 58, 52

      // Damp concrete cavern floor & heavy coffered ceiling slab
      addBox(x0, y0 - 1.4, z0, p.w + 16, 1.4, p.d + 16, PAL.darkStone, 0, 0.56);
      addBox(x0, y1, z0, p.w + 18, 2.4, p.d + 18, PAL.darkStone, 0, 0.44);

      // Enclosing windowless battered cavern retaining walls (north, west, east + split south for lift concourse)
      addBox(x0, y0, z0 - hd - 1.5, p.w + 6, h, 3.0, PAL.darkStone, 0, 0.52);
      addBox(x0 - hw - 1.5, y0, z0, 3.0, h, p.d + 6, PAL.darkStone, 0, 0.52);
      addBox(x0 + hw + 1.5, y0, z0, 3.0, h, p.d + 6, PAL.darkStone, 0, 0.52);
      // South wall leaves X = [-24..+24] open for workers_shift_lift_w (-18, 96) & workers_shift_lift_e (+18, 96)
      addBox(x0 - 41, y0, z0 + hd + 1.5, 34, h, 3.0, PAL.darkStone, 0, 0.52);
      addBox(x0 + 41, y0, z0 + hd + 1.5, 34, h, 3.0, PAL.darkStone, 0, 0.52);
      // Overhead concrete lintel & caged shift-gate header above south lift concourse
      addBox(x0, y1 - 6.0, z0 + hd + 1.0, 48, 6.0, 2.8, PAL.concrete, 0, 0.62);

      // Deep coffered/ribbed ceiling beams spanning the entire cavern every 16 m
      for (let gx = -48; gx <= 48; gx += 16) {
        addBox(x0 + gx, y1 - 2.4, z0, 2.2, 2.4, p.d + 4, PAL.concrete, 0, 0.62);
      }
      for (let gz = -44; gz <= 44; gz += 16) {
        addBox(x0, y1 - 2.2, z0 + gz, p.w + 4, 2.2, 2.2, PAL.concrete, 0, 0.60);
      }

      // Massive battered concrete support piers & low-slung concrete arches pressing down on the plaza & alleys
      const pierCoords = [
        [-20, -24], [20, -24], [-20, 0], [20, 0], [-20, 24], [20, 24],
        [-37, -36], [-37, -12], [-37, 12], [-37, 36],
        [37, -36],  [37, -12],  [37, 12],  [37, 36],
      ];
      const amberLamp = [0.95, 0.68, 0.28];
      for (let pi = 0; pi < pierCoords.length; pi++) {
        const [px, pz] = pierCoords[pi];
        const wx = x0 + px, wz = z0 + pz;
        // Battered monolithic pier shaft + flared capital & concrete arch haunches
        addTaper(wx, y0, wz, 2.15, h - 2.2, PAL.concrete, 0.72);
        addBox(wx, y0, wz, 4.2, 2.2, 4.2, PAL.darkStone, 0, 0.66);
        addBox(wx, y1 - 4.4, wz, 5.2, 2.4, 5.2, PAL.concrete, 0, 0.68);
        // Haunch arch brackets radiating from inner plaza piers
        if (Math.abs(px) === 20) {
          const dir = px < 0 ? 1 : -1;
          addBeam([wx + dir * 1.4, y1 - 7.8, wz], [wx + dir * 8.5, y1 - 2.2, wz], 1.6, 2.0, PAL.concrete, 0.66);
          // Dim sickly amber work-lamp mounted on inner plaza piers (y = y0 + 5.8 m)
          addBox(wx + dir * 2.05, y0 + 5.4, wz, 0.42, 0.56, 0.42, amberLamp, 0, 2.08);
        }
        subterraneanColliders.push({
          shape: "rect",
          x: wx,
          z: wz,
          w: 4.2,
          d: 4.2,
          y0,
          y1,
          id: `s1_pier_${pi}`,
        });
      }

      // Dense claustrophobic labyrinth of 20 monolithic concrete residential slabs (4.8 m cramped alleys!)
      const bw = 13.4, bd = 14.8, bh = h - 2.6;
      const slots = [
        // West outer row (x = -47.5) & West inner row (x = -29.0) -> 5.1 m alley at x = -38.2
        [-47.5, -36], [-47.5, -16], [-47.5, 4], [-47.5, 24], [-47.5, 42],
        [-29.0, -36], [-29.0, -16], [-29.0, 4], [-29.0, 24],
        // East inner row (x = +29.0) & East outer row (x = +47.5) -> 5.1 m alley at x = +38.2
        [29.0, -36],  [29.0, -16],  [29.0, 4],  [29.0, 24],
        [47.5, -36],  [47.5, -16],  [47.5, 4],  [47.5, 24],  [47.5, 42],
        // North wall flanking slabs (z = -38 -> z = 2)
        [-11.0, -38], [11.0, -38],
      ];
      for (let bi = 0; bi < slots.length; bi++) {
        const [ox, oz] = slots[bi];
        const bx = x0 + ox, bz = z0 + oz;
        // Recessed dark interior slit-window core
        addBox(bx, y0, bz, bw - 1.1, bh, bd - 1.1, PAL.recessGlass, 0, 0.36);
        // Heavy battered concrete corner buttresses
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            addBox(bx + sx * (bw * 0.5 - 1.0), y0, bz + sz * (bd * 0.5 - 1.0), 2.1, bh, 2.1, PAL.tenement, 0, 0.78);
          }
        }
        // Dense vertical concrete cell mullions creating prison-like slit windows
        for (let m = -1; m <= 1; m++) {
          const mx = bx + m * 3.1;
          addBox(mx, y0, bz + bd * 0.5 - 0.45, 1.35, bh, 0.95, PAL.tenement, 0, 0.76);
          addBox(mx, y0, bz - bd * 0.5 + 0.45, 1.35, bh, 0.95, PAL.tenement, 0, 0.76);
          const mz = bz + m * 3.4;
          addBox(bx + bw * 0.5 - 0.45, y0, mz, 0.95, bh, 1.35, PAL.tenement, 0, 0.76);
          addBox(bx - bw * 0.5 + 0.45, y0, mz, 0.95, bh, 1.35, PAL.tenement, 0, 0.76);
        }
        // Tight 3.4 m floor-to-floor heavy concrete lintel bands + exterior iron-railed access galleries
        for (let fy = y0 + 3.4; fy < y1 - 2.6; fy += 3.4) {
          addBox(bx, fy, bz, bw + 0.25, 1.45, bd + 0.25, PAL.tenement, 0, 0.72);
          // Iron exterior walkway gallery on lower 3 tiers facing the alleys
          if (fy < y0 + 11.5) {
            addBox(bx, fy + 0.05, bz, bw + 1.15, 0.16, bd + 1.15, PAL.iron, 0, 0.68);
          }
        }
        // Ground-floor recessed iron blast door on inward-facing side
        const doorDir = ox < 0 ? 1 : -1;
        addBox(bx + doorDir * (bw * 0.5 + 0.05), y0, bz, 0.45, 2.8, 2.4, PAL.iron, 0, 0.62);
        addBox(bx + doorDir * (bw * 0.5 + 0.25), y0 + 2.8, bz, 0.85, 0.55, 3.0, PAL.concrete, 0, 0.74);

        subterraneanColliders.push({
          shape: "rect",
          x: bx,
          z: bz,
          w: bw,
          d: bd,
          y0,
          y1,
          id: `s1_tenement_${bi}`,
        });
      }

      // Overhead industrial utility pipes, conduits & iron catwalks spanning the narrow East/West alleys!
      for (const alleyX of [-38.2, 38.2]) {
        // Longitudinal steam mains & conduit runs overhead at y0 + 10.5 m and y0 + 15.2 m
        addBeam([x0 + alleyX - 1.1, y0 + 10.5, z0 - 44], [x0 + alleyX - 1.1, y0 + 10.5, z0 + 42], 0.65, 0.65, PAL.iron, 0.72);
        addBeam([x0 + alleyX + 1.1, y0 + 11.4, z0 - 44], [x0 + alleyX + 1.1, y0 + 11.4, z0 + 42], 0.48, 0.48, PAL.bronze, 0.78);
        addBeam([x0 + alleyX, y0 + 15.2, z0 - 44], [x0 + alleyX, y0 + 15.2, z0 + 42], 0.85, 0.85, PAL.steel, 0.68);
        // Cross-alley iron catwalks & pipe hangers every 16 m + dim alley work-lamps
        for (let az = -36; az <= 32; az += 16) {
          addBox(x0 + alleyX, y0 + 7.2, z0 + az, 5.4, 0.24, 1.8, PAL.iron, 0, 0.70);
          addBox(x0 + alleyX, y0 + 8.1, z0 + az + 0.85, 5.4, 0.12, 0.10, PAL.steel, 0, 0.75);
          addBox(x0 + alleyX, y0 + 8.1, z0 + az - 0.85, 5.4, 0.12, 0.10, PAL.steel, 0, 0.75);
          // Dim sickly amber alley work-lamp beneath catwalk
          addBox(x0 + alleyX, y0 + 6.75, z0 + az, 0.36, 0.28, 0.36, amberLamp, 0, 2.02);
        }
      }

      // Sunken Alarm Gong Amphitheater Plaza: recessed floor drainage channels, iron crowd barriers & bronze Gong
      for (const side of [-1, 1]) {
        // Drainage gutter channels & cast-iron grates flanking the central shift-march concourse
        addBox(x0 + side * 12.2, y0 + 0.01, z0 + 4, 0.95, 0.04, 68, PAL.darkStone, 0, 0.42);
        for (let gz = -26; gz <= 34; gz += 6) {
          addBox(x0 + side * 12.2, y0 + 0.045, z0 + gz, 0.78, 0.03, 1.2, PAL.iron, 0, 0.72);
        }
        // Iron crowd-control barriers defining the shift-change lanes around the Alarm Gong
        addBox(x0 + side * 9.5, y0, z0, 0.28, 1.15, 16.0, PAL.iron, 0, 0.76);
        subterraneanColliders.push({
          shape: "rect",
          x: x0 + side * 9.5,
          z: z0,
          w: 0.45,
          d: 16.0,
          y0,
          y1: y0 + 1.3,
          id: `s1_plaza_barrier_${side < 0 ? "w" : "e"}`,
        });
      }

      // Stark stepped concrete Alarm Gong dais + colossal bronze Gong monolith
      addCyl(x0, y0, z0, 7.6, 0.65, PAL.darkStone, 0.72);
      addCyl(x0, y0 + 0.65, z0, 5.8, 0.95, PAL.concrete, 0.82);
      addBox(x0 - 2.8, y0 + 1.6, z0, 1.05, 8.2, 1.05, PAL.bronze, 0, 0.95);
      addBox(x0 + 2.8, y0 + 1.6, z0, 1.05, 8.2, 1.05, PAL.bronze, 0, 0.95);
      addBox(x0, y0 + 9.2, z0, 7.2, 1.1, 1.35, PAL.bronze, 0, 0.98);
      addCyl(x0, y0 + 4.8, z0, 2.4, 0.52, PAL.portalTrim, 1.08);
      subterraneanColliders.push({
        shape: "circle",
        x: x0,
        z: z0,
        r: 5.8,
        y0,
        y1: y0 + 10.0,
        id: "s1_alarm_gong_dais",
      });
      return;
    }

    if (p.id === "catacombs") {
      // Stratum I: Ancient Rock-Cut Subterranean Crypt, Stepped Alcoves, Low Vaulted Ribs & Maria's Shrine
      const y0 = p.baseY; // -126 m
      const y1 = p.roofY; // -104 m
      const x0 = p.x, z0 = p.z; // (92, -24)
      const hw = p.w * 0.5, hd = p.d * 0.5; // 28, 24

      addBox(x0, y0 - 1.4, z0, p.w + 4, 1.4, p.d + 4, PAL.catacomb, 0, 0.62);
      addBox(x0, y1, z0, p.w + 4, 2.2, p.d + 4, PAL.darkStone, 0, 0.42);

      // Enclosed dark rock-cut limestone crypt perimeter walls (zero bright sky leak!)
      addBox(x0, y0, z0 - hd - 1.0, p.w + 4, h, 2.2, PAL.catacomb, 0, 0.54);
      addBox(x0, y0, z0 + hd + 1.0, p.w + 4, h, 2.2, PAL.catacomb, 0, 0.54);
      addBox(x0 - hw - 1.0, y0, z0, 2.2, h, p.d + 4, PAL.catacomb, 0, 0.54);
      addBox(x0 + hw + 1.0, y0, z0, 2.2, h, p.d + 4, PAL.catacomb, 0, 0.54);

      // Stepped stone crypt alcoves & buttress bays along West and East walls
      for (let az = -18; az <= 18; az += 9) {
        for (const side of [-1, 1]) {
          const ax = x0 + side * (hw - 2.0);
          addBox(ax, y0, z0 + az, 3.6, h, 2.6, PAL.catacomb, 0, 0.64);
          // Stepped tomb ledge inside each alcove
          addBox(ax - side * 0.6, y0, z0 + az + 4.5, 2.2, 1.35, 5.2, PAL.warmSand, 0, 0.70);
        }
        // Low-slung vaulted stone ceiling ribs spanning across the crypt nave
        addBox(x0, y1 - 3.2, z0 + az, p.w - 2.0, 2.6, 1.8, PAL.catacomb, 0, 0.58);
        addBeam([x0 - hw + 2.5, y1 - 8.5, z0 + az], [x0 - 8, y1 - 2.2, z0 + az], 1.6, 2.0, PAL.catacomb, 0.60);
        addBeam([x0 + hw - 2.5, y1 - 8.5, z0 + az], [x0 + 8, y1 - 2.2, z0 + az], 1.6, 2.0, PAL.catacomb, 0.60);
      }

      // Rough monolithic stepped stone pillars framing the central nave
      let cpi = 0;
      for (const ix of [-1, 1]) {
        for (const iz of [-1.4, -0.45, 0.55, 1.45]) {
          const cx = x0 + ix * 10.5;
          const cz = z0 + iz * 9.5;
          addBox(cx, y0, cz, 3.6, 1.8, 3.6, PAL.darkStone, 0, 0.64);
          addTaper(cx, y0 + 1.8, cz, 1.55, h - 4.4, PAL.catacomb, 0.76);
          addBox(cx, y1 - 3.0, cz, 4.2, 2.6, 4.2, PAL.catacomb, 0, 0.68);
          subterraneanColliders.push({
            shape: "rect",
            x: cx,
            z: cz,
            w: 3.6,
            d: 3.6,
            y0,
            y1,
            id: `s1_catacomb_pillar_${cpi++}`,
          });
        }
      }

      // Maria's stark stone altar dais + cluster of weathered crosses + glowing wax candle clusters (clear of shaft at z=-32!)
      const altarZ = z0 - 16.5; // z = -40.5
      addBox(x0, y0, altarZ, 11.0, 1.1, 6.2, PAL.catacomb, 0, 0.78);
      addBox(x0, y0 + 1.1, altarZ - 0.5, 7.6, 1.4, 4.0, PAL.warmSand, 0, 0.88);
      // Central tall cross + flanking smaller wooden crosses
      const crossDefs = [
        [0, 7.8, 3.2], [-2.8, 5.2, 2.1], [2.8, 5.4, 2.2], [-4.8, 4.2, 1.6], [4.8, 4.0, 1.6],
      ];
      for (const [cxOff, ch, cw] of crossDefs) {
        addBox(x0 + cxOff, y0 + 2.5, altarZ - 1.4, 0.34, ch, 0.34, PAL.timber, 0, 0.84);
        addBox(x0 + cxOff, y0 + 2.5 + ch * 0.66, altarZ - 1.4, cw, 0.30, 0.30, PAL.timber, 0, 0.86);
      }
      // Warm glowing candle clusters (always-on emissive cavity 2.35)
      const candleCol = [1.0, 0.78, 0.38];
      for (const [kx, kz] of [[-3.2, 1.4], [-1.6, 1.8], [0, 1.9], [1.6, 1.8], [3.2, 1.4], [-5.2, 0.2], [5.2, 0.2]]) {
        addCyl(x0 + kx, y0 + 1.1, altarZ + kz, 0.12, 0.72, PAL.paleStone, 0.92);
        addCyl(x0 + kx, y0 + 1.82, altarZ + kz, 0.14, 0.28, candleCol, 2.38);
      }
      subterraneanColliders.push({
        shape: "rect",
        x: x0,
        z: altarZ,
        w: 11.0,
        d: 6.2,
        y0,
        y1: y0 + 5.0,
        id: "s1_catacomb_altar",
      });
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

  // ---------------------------------------------------------------------------
  // RING 1 GRAND CANYON ZERO-LOT-LINE PARTY-WALL INFILL WINGS
  // ---------------------------------------------------------------------------
  function buildCanyonPartyWallInfill() {
    const find = (id) => C.parcels.find((p) => p.id === id);
    const pairs = [
      // West Canyon Wall (shoulder-to-shoulder unbroken vertical chasm)
      ["west_fin", "west_glass", 118, PAL.darkStone],
      ["west_glass", "west_bank", 104, PAL.slate],
      ["west_bank", "inner_west", 88, PAL.concrete],
      ["inner_west", "north_steps", 102, PAL.limestone],
      ["north_steps", "west_drum", 96, PAL.slate],
      // East Canyon Wall (shoulder-to-shoulder unbroken vertical chasm)
      ["east_grid", "east_sign", 126, PAL.concrete],
      ["east_sign", "east_court", 114, PAL.bronze],
      ["east_court", "east_ribs", 108, PAL.paleStone],
      ["east_ribs", "inner_east", 94, PAL.darkStone],
      ["inner_east", "north_press", 112, PAL.limestone],
      ["north_press", "east_drum", 92, PAL.bronze],
    ];

    let idx = 0;
    for (const [idA, idB, h, col] of pairs) {
      const a = find(idA), b = find(idB);
      if (!a || !b) continue;
      // Compute exact Z span between the two adjacent parcels (a is south, b is north)
      const aSouth = a.z - a.d * 0.5;
      const bNorth = b.z + b.d * 0.5;
      const gapD = aSouth - bNorth;
      if (gapD <= 0.2) continue;

      const cz = (aSouth + bNorth) * 0.5;
      const d = gapD + 1.2; // +0.6 m socket into each neighboring tower (0 m party-wall seam!)
      const isWest = a.x < 0;
      const innerFace = isWest
        ? Math.min(a.x + a.w * 0.5, b.x + b.w * 0.5)
        : Math.max(a.x - a.w * 0.5, b.x - b.w * 0.5);
      const w = Math.min(a.w, b.w) * 0.88;
      const cx = isWest ? innerFace - w * 0.5 : innerFace + w * 0.5;
      const y0 = Math.max(0, Math.min(a.baseY, b.baseY));
      const height = h - y0;
      if (height <= 8) continue;

      // Ground podium + crisp 1920s Berlin horizontal Art Deco parapet signage band
      const podH = Math.min(15.5, height * 0.3);
      addBox(cx, y0, cz, w + 0.3, podH, d, PAL.darkStone, 0, 0.86);
      addBox(cx, y0 + podH - 1.6, cz, w + 0.9, 1.5, d + 0.2, PAL.bronze, 0, 1.02);
      addBox(cx, y0 + podH, cz, w + 1.1, 1.1, d + 0.2, PAL.paleStone, 0, 1.04);

      // Recessed glazed party-wall infill shaft + horizontal 4.2 m spandrel bands + setback crown
      const shY0 = y0 + podH + 1.1;
      const shH = height - podH - 1.1;
      addBox(cx, shY0, cz, w - 0.5, shH, d, PAL.recessGlass, 0, 0.58);
      for (let fy = shY0 + 4.2; fy < h - 1.5; fy += 4.2) {
        addBox(cx, fy, cz, w + 0.15, 1.0, d, col, 0, 0.90);
      }
      addBox(cx, h - 1.2, cz, w + 0.8, 1.4, d + 0.2, PAL.paleStone, 0, 1.02);

      // Register solid physical collider for the party-wall infill wing
      subterraneanColliders.push({
        shape: "rect",
        x: cx,
        z: cz,
        w,
        d,
        y0,
        y1: h,
        id: `canyon_infill_${idx++}`,
      });
    }
  }

  function populateAll() {
    const t0 = performance.now();
    cursors.fill(0);
    subterraneanColliders.length = 0;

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

    buildCanyonPartyWallInfill();

    if (root.METROPOLIS_FABRIC?.buildFabric) {
      root.METROPOLIS_FABRIC.buildFabric(api);
    }
    if (root.METROPOLIS_DISTRICTS?.buildDistricts) {
      root.METROPOLIS_DISTRICTS.buildDistricts(api);
    }
    if (root.METROPOLIS_STREETSCAPE?.buildStreetscape) {
      root.METROPOLIS_STREETSCAPE.buildStreetscape(api);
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
    getSubterraneanColliders: () => subterraneanColliders,
  };

  root.METROPOLIS_KITS = api;
})(typeof globalThis !== "undefined" ? globalThis : window);

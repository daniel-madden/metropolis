/**
 * METROPOLIS (1927) — v4.0 WORLD SIMULATION ENGINE (Step 6)
 *
 * Zero-GC dynamic simulation decoupled from rendering:
 *   - Articulated Hochbahn (+124 m), Trench (-4 m), and Machine (-44 m) trains
 *   - Scheduled 1920s Art Deco automobiles on Grand Boulevard & Babel Ring Road
 *   - 4 interactive driveable 1920s motorcars (E enter/exit, WASD drive, Shift handbrake)
 *   - Boardable passing trains (E board/alight)
 *   - 10 circling biplanes / air-taxis around Babel Star Deck & upper canyon
 *   - 112 scheduled citizens & shift-change workers across S1, S2, and S3
 *   - Kinetic Heart Machine dynamo rings & reciprocating pistons (S2)
 *
 * Reads 100% of splines, parcels, and elevations from globalThis.METROPOLIS_CONTRACT.
 * Renders ALL dynamic instances in 1 WebGL 2 instanced draw call.
 */
(function (root) {
  "use strict";

  const C = root.METROPOLIS_CONTRACT;
  if (!C) {
    throw new Error("METROPOLIS_CONTRACT is required before sim.js");
  }

  const TAU = Math.PI * 2;
  const FLOATS_PER_INST = 12;
  const MAX_DYN_INST = 2400;

  // Pre-allocated zero-GC instance buffer & cursor
  const dynPool = new Float32Array(MAX_DYN_INST * FLOATS_PER_INST);
  const dynCursor = new Uint32Array(1);

  // Scratch pose object reused across spline queries (zero per-frame GC)
  const scratchPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };

  function pushBox(x, y, z, sx, sy, sz, yaw, pitch, r, g, b, cav) {
    const idx = dynCursor[0];
    if (idx >= MAX_DYN_INST) return;
    dynCursor[0] = idx + 1;
    const o = idx * FLOATS_PER_INST;
    dynPool[o] = x;
    dynPool[o + 1] = y;
    dynPool[o + 2] = z;
    dynPool[o + 3] = sx;
    dynPool[o + 4] = sy;
    dynPool[o + 5] = sz;
    dynPool[o + 6] = yaw;
    dynPool[o + 7] = pitch;
    dynPool[o + 8] = r;
    dynPool[o + 9] = g;
    dynPool[o + 10] = b;
    dynPool[o + 11] = cav;
  }

  // ---------------------------------------------------------------------------
  // DISTANCE-PARAMETERIZED CLOSED SPLINE SAMPLERS (FROM CONTRACT CORRIDORS)
  // ---------------------------------------------------------------------------
  function buildSpline(corridorId) {
    const c = C.transitCorridors.find((x) => x.id === corridorId);
    if (!c) return null;
    const pts = c.points;
    const segLen = new Float32Array(pts.length - 1);
    const cumLen = new Float32Array(pts.length);
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(
        pts[i][0] - pts[i - 1][0],
        pts[i][1] - pts[i - 1][1],
        pts[i][2] - pts[i - 1][2]
      );
      segLen[i - 1] = d;
      total += d;
      cumLen[i] = total;
    }
    return { id: c.id, stratum: c.stratum, pts, segLen, cumLen, totalLen: total };
  }

  function sampleSpline(sp, distM, out) {
    const len = sp.totalLen;
    let d = ((distM % len) + len) % len;
    const pts = sp.pts;
    const cum = sp.cumLen;
    let seg = 0;
    for (let i = 0; i < sp.segLen.length; i++) {
      if (d <= cum[i + 1] || i === sp.segLen.length - 1) {
        seg = i;
        break;
      }
    }
    const sl = sp.segLen[seg] || 1;
    const t = Math.max(0, Math.min(1, (d - cum[seg]) / sl));
    const a = pts[seg];
    const b = pts[seg + 1];
    out.x = a[0] + (b[0] - a[0]) * t;
    out.y = a[1] + (b[1] - a[1]) * t;
    out.z = a[2] + (b[2] - a[2]) * t;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const horiz = Math.hypot(dx, dz) || 1;
    out.yaw = Math.atan2(dx, dz);
    out.pitch = -Math.atan2(dy, horiz);
    return out;
  }

  const spHochbahn = buildSpline("hochbahn_sky_loop");
  const spTrench = buildSpline("canyon_trench_rail_loop");
  const spMachine = buildSpline("machine_service_loop");
  const spWestRoad = buildSpline("grand_boulevard_loop");
  const spEastRoad = buildSpline("east_boulevard_loop");
  const spRingRoad = buildSpline("babel_ring_road");

  // ---------------------------------------------------------------------------
  // SIMULATION AGENTS (ALL PRE-ALLOCATED AT INIT)
  // ---------------------------------------------------------------------------
  const trains = [];
  if (spHochbahn) {
    for (let i = 0; i < 3; i++) {
      trains.push({
        id: `hochbahn_${i + 1}`,
        name: `Hochbahn Express #${i + 1}`,
        spline: spHochbahn,
        cars: 4,
        speed: 19.0,
        dist: (spHochbahn.totalLen * i) / 3,
        x: 0, y: 0, z: 0, yaw: 0,
      });
    }
  }
  if (spTrench) {
    for (let i = 0; i < 2; i++) {
      trains.push({
        id: `trench_${i + 1}`,
        name: `Canyon Trench Local #${i + 1}`,
        spline: spTrench,
        cars: 3,
        speed: 14.5,
        dist: (spTrench.totalLen * i) / 2,
        x: 0, y: 0, z: 0, yaw: 0,
      });
    }
  }
  if (spMachine) {
    for (let i = 0; i < 2; i++) {
      trains.push({
        id: `machine_${i + 1}`,
        name: `Machine Service Shuttle #${i + 1}`,
        spline: spMachine,
        cars: 3,
        speed: 11.0,
        dist: (spMachine.totalLen * i) / 2,
        x: 0, y: 0, z: 0, yaw: 0,
      });
    }
  }

  // Scheduled ambient 1920s Art Deco automobiles
  const traffic = [];
  const roadColors = [
    [0.18, 0.20, 0.24],
    [0.28, 0.24, 0.20],
    [0.24, 0.28, 0.30],
    [0.44, 0.36, 0.24], // 1920s ochre taxi
    [0.20, 0.22, 0.25],
  ];
  function seedRoadTraffic(sp, count, laneOffset, speedBase) {
    if (!sp) return;
    for (let i = 0; i < count; i++) {
      traffic.push({
        spline: sp,
        dist: (sp.totalLen * i) / count,
        speed: speedBase + (i % 3) * 1.6,
        lane: laneOffset,
        col: roadColors[i % roadColors.length],
        isBus: i % 6 === 0,
      });
    }
  }
  seedRoadTraffic(spWestRoad, 11, -2.6, 10.5);
  seedRoadTraffic(spEastRoad, 11, 2.6, 11.2);
  seedRoadTraffic(spRingRoad, 12, -3.2, 13.0);

  // 4 Interactive Driveable 1920s Motorcars (derived from contract coordinates)
  const driveableCars = [];
  const gc02 = C.goldenCameras.find((g) => g.id === "GC-02");
  if (gc02) {
    driveableCars.push({
      id: "car_boulevard_west",
      name: "1927 Touring Sedan (Grand Boulevard)",
      x: gc02.eye[0] + 4.0,
      y: 0.0,
      z: gc02.eye[2] - 8.0,
      yaw: Math.PI, // Facing North (-Z)
      speed: 0,
      steer: 0,
      col: [0.76, 0.68, 0.50],
    });
  }
  if (spEastRoad) {
    sampleSpline(spEastRoad, 42, scratchPose);
    driveableCars.push({
      id: "car_boulevard_east",
      name: "1927 Coupe (East Commercial)",
      x: scratchPose.x + 2.5,
      y: scratchPose.y,
      z: scratchPose.z,
      yaw: scratchPose.yaw,
      speed: 0,
      steer: 0,
      col: [0.36, 0.44, 0.52],
    });
  }
  if (spRingRoad) {
    sampleSpline(spRingRoad, 120, scratchPose);
    driveableCars.push({
      id: "car_babel_ring",
      name: "1927 Limousine (Babel Ring Road)",
      x: scratchPose.x,
      y: scratchPose.y,
      z: scratchPose.z,
      yaw: scratchPose.yaw,
      speed: 0,
      steer: 0,
      col: [0.68, 0.58, 0.44],
    });
  }
  const cathedral = C.parcels.find((p) => p.id === "gothic_cathedral");
  if (cathedral) {
    driveableCars.push({
      id: "car_domplatz",
      name: "1927 Roadster (Domplatz)",
      x: cathedral.x - cathedral.w * 0.5 - 10,
      y: 0.0,
      z: cathedral.z + 4,
      yaw: Math.PI * 0.5,
      speed: 0,
      steer: 0,
      col: [0.58, 0.34, 0.30],
    });
  }

  // 10 Circling Biplanes / Air-Taxis around broadened Babel Star Deck & Upper Canyon
  const babel = C.parcels.find((p) => p.id === "babel_tower");
  const BC_SIM = C.babelClearance || { BABEL_BASE_R: 165, BABEL_PLAZA_R: 220 };
  const aircraft = [];
  if (babel) {
    for (let i = 0; i < 10; i++) {
      aircraft.push({
        cx: babel.x,
        cz: babel.z + (i < 4 ? 130 : 0),
        alt: babel.starDeckY + 25 + (i % 5) * 34,
        radius: i < 4 ? 210 + i * 28 : Math.max(BC_SIM.BABEL_BASE_R + 65, babel.starRadius + 95) + (i % 4) * 34,
        angle: (i / 10) * TAU,
        angSpeed: (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 4) * 0.03),
      });
    }
  }

  // 112 Scheduled Citizens & Shift-Change Workers across S1, S2, S3
  const citizens = [];
  const workersCity = C.parcels.find((p) => p.id === "workers_city");
  const heartMachine = C.parcels.find((p) => p.id === "heart_machine");
  const shiftHall = C.parcels.find((p) => p.id === "shift_exchange");

  // S1: 48 rhythmic marching shift-change workers in 4 columns around Alarm Gong
  if (workersCity) {
    for (let colIdx = 0; colIdx < 4; colIdx++) {
      const laneX = workersCity.x + (colIdx < 2 ? -14 + colIdx * 4 : 10 + (colIdx - 2) * 4);
      const dir = colIdx < 2 ? -1 : 1;
      for (let i = 0; i < 12; i++) {
        citizens.push({
          kind: "worker",
          stratum: "S1",
          x0: laneX,
          z0: workersCity.z - 32,
          x1: laneX,
          z1: workersCity.z + 32,
          y: workersCity.baseY,
          t: i / 12,
          speed: 0.035 * dir,
          col: [0.16, 0.18, 0.24],
        });
      }
    }
  }
  // S2: 24 industrial workers around Heart Machine & Shift Exchange
  if (heartMachine) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const r = 21 + (i % 2) * 4;
      citizens.push({
        kind: "orbit_worker",
        stratum: "S2",
        cx: heartMachine.x,
        cz: heartMachine.z,
        r,
        y: heartMachine.baseY,
        angle: a,
        angSpeed: (i % 2 === 0 ? 0.06 : -0.05),
        col: [0.22, 0.20, 0.22],
      });
    }
  }
  if (shiftHall) {
    for (let i = 0; i < 10; i++) {
      citizens.push({
        kind: "worker",
        stratum: "S2",
        x0: shiftHall.x - 18,
        z0: shiftHall.z - 8 + (i % 2) * 16,
        x1: shiftHall.x + 18,
        z1: shiftHall.z - 8 + (i % 2) * 16,
        y: shiftHall.baseY,
        t: i / 10,
        speed: i % 2 === 0 ? 0.04 : -0.04,
        col: [0.20, 0.20, 0.24],
      });
    }
  }
  // S3: 40 strolling pedestrians strictly on raised (+0.18 m) Grand Boulevard sidewalks, crosswalks & Domplatz parvis
  if (gc02) {
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      // Keep strictly inside raised sidewalk corridors (West: -15.6..-14.9, East: +15.0..+16.8)
      const px = side < 0 ? -15.55 + (i % 2) * 0.45 : 15.2 + (i % 3) * 0.65;
      citizens.push({
        kind: "pedestrian",
        stratum: "S3",
        x0: px,
        z0: 66,
        x1: px,
        z1: 160,
        y: 0.18,
        t: (i * 0.073) % 1,
        speed: (i % 4 < 2 ? 1 : -1) * 0.014,
        col: i % 3 === 0 ? [0.34, 0.30, 0.26] : [0.24, 0.26, 0.30],
      });
    }
    // 4 pedestrians crossing at the Z = 165 m Grand Boulevard crosswalk
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      citizens.push({
        kind: "pedestrian",
        stratum: "S3",
        x0: side * 14.2,
        z0: 164.5 + (i % 2) * 1.0,
        x1: side * 5.6,
        z1: 164.5 + (i % 2) * 1.0,
        y: 0.02,
        t: (i * 0.27) % 1,
        speed: (i % 2 === 0 ? 1 : -1) * 0.045,
        col: [0.30, 0.28, 0.26],
      });
    }
  }
  if (cathedral) {
    for (let i = 0; i < 12; i++) {
      citizens.push({
        kind: "pedestrian",
        stratum: "S3",
        x0: 74.5 + (i % 3) * 1.8,
        z0: 132,
        x1: 74.5 + (i % 3) * 1.8,
        z1: 164,
        y: 0.18,
        t: i / 12,
        speed: (i % 2 === 0 ? 1 : -1) * 0.022,
        col: [0.28, 0.26, 0.28],
      });
    }
  }

  // ---------------------------------------------------------------------------
  // EMIT GEOMETRY HELPERS FOR EACH AGENT CLASS (ZERO-GC)
  // ---------------------------------------------------------------------------
  function emitCar(x, y, z, yaw, pitch, col, isBus) {
    const w = isBus ? 2.2 : 1.75;
    const len = isBus ? 7.2 : 4.4;
    const h = isBus ? 2.4 : 1.25;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);

    // Chassis + upper cabin
    pushBox(x, y + h * 0.5 + 0.25, z, w, h * 0.72, len, yaw, pitch, col[0], col[1], col[2], 0.96);
    pushBox(
      x - fx * (len * 0.08),
      y + h + (isBus ? 0.35 : 0.15),
      z - fz * (len * 0.08),
      w * 0.86,
      isBus ? 0.9 : 0.65,
      len * 0.56,
      yaw,
      pitch,
      col[0] * 0.85,
      col[1] * 0.85,
      col[2] * 0.85,
      0.92
    );
    // Warm incandescent headlights (#ffdfa8, emissive cavity = 2.25)
    for (const s of [-0.58, 0.58]) {
      pushBox(
        x + fx * (len * 0.51) + rx * (w * 0.35 * s),
        y + 0.72,
        z + fz * (len * 0.51) + rz * (w * 0.35 * s),
        0.26, 0.24, 0.14, yaw, pitch, 1.0, 0.875, 0.659, 2.35
      );
      // Red tail-lights
      pushBox(
        x - fx * (len * 0.51) + rx * (w * 0.35 * s),
        y + 0.68,
        z - fz * (len * 0.51) + rz * (w * 0.35 * s),
        0.22, 0.18, 0.12, yaw, pitch, 0.95, 0.22, 0.18, 2.0
      );
    }
  }

  function emitTrainCar(x, y, z, yaw, pitch, isLead) {
    const w = 3.1, h = 3.2, len = 11.4;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    // Streamlined 1920s metallic car body
    pushBox(x, y + h * 0.5 + 0.35, z, w, h, len, yaw, pitch, 0.36, 0.40, 0.44, 0.95);
    // Warm illuminated passenger window ribbon (#ffdfa8, emissive cavity = 2.18)
    pushBox(x, y + h * 0.64 + 0.35, z, w + 0.12, 0.95, len * 0.82, yaw, pitch, 1.0, 0.875, 0.659, 2.18);
    // Roof crown
    pushBox(x, y + h + 0.48, z, w * 0.78, 0.38, len * 0.94, yaw, pitch, 0.56, 0.58, 0.60, 1.0);
    if (isLead) {
      pushBox(x + fx * (len * 0.52), y + 1.3, z + fz * (len * 0.52), 0.7, 0.55, 0.2, yaw, pitch, 1.0, 0.9, 0.7, 2.5);
    }
  }

  function emitBiplane(x, y, z, yaw) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    // Fuselage
    pushBox(x, y, z, 1.4, 1.3, 9.2, yaw, 0, 0.74, 0.70, 0.62, 1.02);
    // Upper & lower biplane wings
    pushBox(x + fx * 1.1, y + 1.15, z + fz * 1.1, 12.6, 0.24, 2.2, yaw, 0, 0.84, 0.80, 0.72, 1.04);
    pushBox(x + fx * 1.1, y - 0.55, z + fz * 1.1, 11.4, 0.22, 2.0, yaw, 0, 0.76, 0.72, 0.64, 0.98);
    // Tail stabilizer + fin
    pushBox(x - fx * 4.0, y + 0.2, z - fz * 4.0, 3.8, 0.2, 1.2, yaw, 0, 0.72, 0.68, 0.60, 1.0);
    pushBox(x - fx * 4.0, y + 1.0, z - fz * 4.0, 0.22, 1.8, 1.4, yaw, 0, 0.72, 0.68, 0.60, 1.0);
    // Warm navigation beacon
    pushBox(x + fx * 4.7, y, z + fz * 4.7, 0.55, 0.55, 0.55, yaw, 0, 1.0, 0.875, 0.659, 2.45);
  }

  function emitCitizen(x, y, z, yaw, col, bob) {
    // 1.75 m silhouetted 1920s coat + head
    pushBox(x, y + 0.65 + bob, z, 0.48, 1.26, 0.34, yaw, 0, col[0], col[1], col[2], 0.92);
    pushBox(x, y + 1.52 + bob, z, 0.28, 0.32, 0.28, yaw, 0, 0.72, 0.64, 0.56, 0.98);
  }

  // ---------------------------------------------------------------------------
  // SIMULATION UPDATE STEP (PURE MATH, ZERO-GC)
  // ---------------------------------------------------------------------------
  let simTime = 0;

  function update(dt) {
    simTime += dt;
    dynCursor[0] = 0;

    // 1. Articulated Trains
    for (let ti = 0; ti < trains.length; ti++) {
      const tr = trains[ti];
      tr.dist = (tr.dist + tr.speed * dt) % tr.spline.totalLen;
      for (let c = 0; c < tr.cars; c++) {
        sampleSpline(tr.spline, tr.dist - c * 12.2, scratchPose);
        if (c === 0) {
          tr.x = scratchPose.x;
          tr.y = scratchPose.y;
          tr.z = scratchPose.z;
          tr.yaw = scratchPose.yaw;
        }
        emitTrainCar(scratchPose.x, scratchPose.y, scratchPose.z, scratchPose.yaw, scratchPose.pitch, c === 0);
      }
    }

    // 2. Ambient 1920s Automobiles (clamped to continuous S3 roadbeds outside Babel plinth)
    for (let i = 0; i < traffic.length; i++) {
      const v = traffic[i];
      v.dist = (v.dist + v.speed * dt) % v.spline.totalLen;
      sampleSpline(v.spline, v.dist, scratchPose);
      const nx = Math.cos(scratchPose.yaw);
      const nz = -Math.sin(scratchPose.yaw);
      let cx = scratchPose.x + nx * v.lane;
      let cz = scratchPose.z + nz * v.lane;
      let cy = Math.max(0.0, scratchPose.y);
      if (babel) {
        const dx = cx - babel.x;
        const dz = cz - babel.z;
        const dr = Math.hypot(dx, dz);
        const minPlazaR = BC_SIM.BABEL_PLAZA_R;
        if (dr < minPlazaR && dr > 1e-3) {
          cx = babel.x + (dx / dr) * minPlazaR;
          cz = babel.z + (dz / dr) * minPlazaR;
        }
      }
      emitCar(cx, cy, cz, scratchPose.yaw, scratchPose.pitch, v.col, v.isBus);
    }

    // 3. 4 Interactive Driveable Motorcars
    for (let i = 0; i < driveableCars.length; i++) {
      const car = driveableCars[i];
      emitCar(car.x, car.y, car.z, car.yaw, 0, car.col, false);
    }

    // 4. Circling Biplanes / Air-Taxis
    for (let i = 0; i < aircraft.length; i++) {
      const ac = aircraft[i];
      ac.angle = (ac.angle + ac.angSpeed * dt) % TAU;
      const x = ac.cx + Math.cos(ac.angle) * ac.radius;
      const z = ac.cz + Math.sin(ac.angle) * ac.radius;
      const dirSign = ac.angSpeed >= 0 ? 1 : -1;
      const tx = -Math.sin(ac.angle) * dirSign;
      const tz = Math.cos(ac.angle) * dirSign;
      const yaw = Math.atan2(tx, tz);
      const bobY = Math.sin(simTime * 1.4 + i) * 2.2;
      emitBiplane(x, ac.alt + bobY, z, yaw);
    }

    // 4b. 2 Slow-Gliding 1927 Rigid Dirigibles / Zeppelins in Upper Canyon & Babel Airspace
    if (babel) {
      for (let zi = 0; zi < 2; zi++) {
        const ang = (zi * Math.PI + simTime * (zi === 0 ? 0.032 : -0.025)) % TAU;
        const rad = zi === 0 ? 310 : 395;
        const zx = babel.x + Math.cos(ang) * rad;
        const zz = babel.z + (zi === 0 ? 95 : 15) + Math.sin(ang) * rad;
        const zy = (zi === 0 ? 438 : 505) + Math.sin(simTime * 0.45 + zi * 2.1) * 3.5;
        const dirS = zi === 0 ? 1 : -1;
        const zyaw = Math.atan2(-Math.sin(ang) * dirS, Math.cos(ang) * dirS);
        const fx = Math.sin(zyaw), fz = Math.cos(zyaw);
        // Streamlined multi-section duralumin dirigible hull (48 m long) with full aerial fog blending
        pushBox(zx, zy, zz, 9.2, 9.2, 26.0, zyaw, 0, 0.78, 0.76, 0.72, 0.98);
        pushBox(zx + fx * 15.5, zy, zz + fz * 15.5, 6.8, 6.8, 12.0, zyaw, 0, 0.80, 0.78, 0.74, 1.02);
        pushBox(zx - fx * 15.5, zy, zz - fz * 15.5, 6.6, 6.6, 12.0, zyaw, 0, 0.74, 0.72, 0.68, 0.94);
        pushBox(zx + fx * 22.5, zy, zz + fz * 22.5, 3.4, 3.4, 5.2, zyaw, 0, 0.56, 0.54, 0.50, 1.04);
        pushBox(zx - fx * 22.5, zy, zz - fz * 22.5, 3.2, 3.2, 5.2, zyaw, 0, 0.52, 0.50, 0.46, 0.92);
        // Cruciform tail fins
        pushBox(zx - fx * 19.5, zy, zz - fz * 19.5, 13.5, 0.75, 7.0, zyaw, 0, 0.54, 0.52, 0.48, 0.94);
        pushBox(zx - fx * 19.5, zy, zz - fz * 19.5, 0.75, 13.5, 7.0, zyaw, 0, 0.54, 0.52, 0.48, 0.94);
        // Underslung passenger gondola + warm illuminated cabin windows (cavity 2.2)
        pushBox(zx + fx * 4.0, zy - 5.8, zz + fz * 4.0, 2.8, 2.4, 10.5, zyaw, 0, 0.24, 0.26, 0.30, 0.90);
        pushBox(zx + fx * 4.0, zy - 5.9, zz + fz * 4.0, 2.95, 0.85, 8.2, zyaw, 0, 1.0, 0.86, 0.58, 2.2);
      }

      // 4c. 10 Animated Glowing Exterior Elevator Cars tracking Babel's broadened 5 pentagonal flutes
      const elevLoY = 48.0;
      const elevHiY = babel.starDeckY - 14.0;
      const elevLoR = 154.0 + 3.0;
      const elevHiR = 104.0 + 3.0;
      for (let k = 0; k < 5; k++) {
        const fa = -Math.PI * 0.5 + ((k + 0.5) * TAU) / 5;
        const fdx = Math.cos(fa);
        const fdz = Math.sin(fa);
        const ftx = -fdz;
        const ftz = fdx;
        const fyaw = Math.atan2(fdx, fdz);
        for (let cab = 0; cab < 2; cab++) {
          const laneOff = cab === 0 ? -2.9 : 2.9;
          const phase = simTime * (0.095 + k * 0.008) + k * 1.25 + cab * Math.PI;
          const u = 0.5 + 0.5 * Math.sin(phase);
          const cy = elevLoY + (elevHiY - elevLoY) * u;
          const cr = elevLoR + (elevHiR - elevLoR) * u;
          const cx = babel.x + fdx * cr + ftx * laneOff;
          const cz = babel.z + fdz * cr + ftz * laneOff;
          // Dark bronze cab shell + bright glowing incandescent glass cabin (cavity 2.3)
          pushBox(cx, cy, cz, 3.6, 6.6, 2.8, fyaw, 0, 0.22, 0.24, 0.28, 0.92);
          pushBox(cx + fdx * 0.4, cy, cz + fdz * 0.4, 3.0, 4.8, 2.7, fyaw, 0, 1.0, 0.88, 0.62, 2.3);
        }
      }
    }

    // 5. Scheduled Citizens & Shift-Change Workers
    for (let i = 0; i < citizens.length; i++) {
      const p = citizens[i];
      if (p.kind === "orbit_worker") {
        p.angle = (p.angle + p.angSpeed * dt) % TAU;
        const x = p.cx + Math.cos(p.angle) * p.r;
        const z = p.cz + Math.sin(p.angle) * p.r;
        const yaw = p.angle + (p.angSpeed >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        const bob = Math.abs(Math.sin(simTime * 5.2 + i)) * 0.08;
        emitCitizen(x, p.y, z, yaw, p.col, bob);
      } else {
        p.t += p.speed * dt;
        if (p.t > 1) { p.t = 1; p.speed = -p.speed; }
        else if (p.t < 0) { p.t = 0; p.speed = -p.speed; }
        const x = p.x0 + (p.x1 - p.x0) * p.t;
        const z = p.z0 + (p.z1 - p.z0) * p.t;
        const dx = (p.x1 - p.x0) * Math.sign(p.speed);
        const dz = (p.z1 - p.z0) * Math.sign(p.speed);
        const yaw = Math.atan2(dx, dz);
        const bob = Math.abs(Math.sin(simTime * 5.6 + i * 0.7)) * 0.07;
        emitCitizen(x, p.y, z, yaw, p.col, bob);
      }
    }

    // 6. Kinetic Heart Machine Machinery (S2 at heart_machine)
    if (heartMachine) {
      const hx = heartMachine.x;
      const hy = heartMachine.baseY;
      const hz = heartMachine.z;
      const pulse = 0.5 + 0.5 * Math.sin(simTime * 3.2);

      // Two counter-rotating dynamo rotor rings (12 luminous paddles each)
      for (let ring = 0; ring < 2; ring++) {
        const ry = hy + 6.5 + ring * 9.5;
        const spin = simTime * (ring === 0 ? 1.15 : -0.95);
        const rad = 13.8 - ring * 0.9;
        for (let k = 0; k < 12; k++) {
          const a = spin + (k / 12) * TAU;
          pushBox(
            hx + Math.sin(a) * rad,
            ry,
            hz + Math.cos(a) * rad,
            2.4,
            1.4,
            1.2,
            a,
            0,
            1.0,
            0.76 + 0.16 * pulse,
            0.38,
            1.95 + 0.45 * pulse
          );
        }
      }

      // 8 reciprocating vertical hydraulic pistons around the dynamo core
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU + Math.PI / 8;
        const stroke = Math.sin(simTime * 2.8 + k * 0.785) * 4.2;
        pushBox(
          hx + Math.sin(a) * 16.5,
          hy + 10.5 + stroke,
          hz + Math.cos(a) * 16.5,
          1.4,
          9.0,
          1.4,
          a,
          0,
          0.74,
          0.62,
          0.44,
          1.05
        );
      }
    }
  }

  // ---------------------------------------------------------------------------
  // PLAYER VEHICLE & TRAIN INTERACTION HELPERS
  // ---------------------------------------------------------------------------
  function findNearestCar(x, y, z, maxDist = 6.5) {
    let best = null;
    let bestD = maxDist;
    for (const car of driveableCars) {
      const d = Math.hypot(x - car.x, z - car.z);
      if (d < bestD && Math.abs(y - car.y) < 4.0) {
        bestD = d;
        best = car;
      }
    }
    return best;
  }

  function findNearestTrain(x, y, z, maxDist = 14.0) {
    let bestIdx = -1;
    let bestD = maxDist;
    for (let i = 0; i < trains.length; i++) {
      const tr = trains[i];
      const d = Math.hypot(x - tr.x, z - tr.z);
      if (d < bestD && Math.abs(y - tr.y) < 6.0) {
        bestD = d;
        bestIdx = i;
      }
    }
    return bestIdx >= 0 ? { index: bestIdx, train: trains[bestIdx] } : null;
  }

  function stepPlayerCar(car, dt, throttle, steerIn, handbrake, resolveWalls, floorHeightAt) {
    const accel = throttle > 0 ? 18.0 : throttle < 0 ? -14.0 : 0;
    car.speed += accel * dt;
    const drag = handbrake ? 8.5 : 1.6;
    car.speed *= Math.max(0, 1 - drag * dt);
    car.speed = Math.max(-10, Math.min(26, car.speed));
    if (Math.abs(car.speed) < 0.05 && throttle === 0) car.speed = 0;

    if (Math.abs(car.speed) > 0.2) {
      const turnRate = 1.65 * (car.speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(car.speed) / 6);
      car.yaw -= steerIn * turnRate * dt;
    }

    const nx = car.x + Math.sin(car.yaw) * car.speed * dt;
    const nz = car.z + Math.cos(car.yaw) * car.speed * dt;
    const [rx, rz] = resolveWalls(nx, nz, car.y);
    if (Math.hypot(rx - nx, rz - nz) > 0.15) {
      car.speed *= -0.25;
    }
    car.x = rx;
    car.z = rz;
    const fy = floorHeightAt(car.x, car.z, car.y + 1.0);
    if (fy > -Infinity) car.y = fy;
  }

  // ---------------------------------------------------------------------------
  // WEBGL 2 DYNAMIC INSTANCED RENDERER (1 DRAW CALL TOTAL)
  // ---------------------------------------------------------------------------
  let glReady = false;
  let dynVao = null;
  let dynInstBuf = null;

  function makeUnitBoxVerts() {
    const a = [];
    const h = 0.5;
    const tri = (p0, p1, p2) => {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      a.push(p0[0], p0[1], p0[2], nx, ny, nz, p1[0], p1[1], p1[2], nx, ny, nz, p2[0], p2[1], p2[2], nx, ny, nz);
    };
    const quad = (p0, p1, p2, p3) => { tri(p0, p1, p2); tri(p0, p2, p3); };
    quad([-h, h, h], [h, h, h], [h, h, -h], [-h, h, -h]);
    quad([-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]);
    quad([-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]);
    quad([h, -h, -h], [-h, -h, -h], [-h, h, -h], [h, h, -h]);
    quad([h, -h, h], [h, -h, -h], [h, h, -h], [h, h, h]);
    quad([-h, -h, -h], [-h, -h, h], [-h, h, h], [-h, h, -h]);
    return new Float32Array(a);
  }

  function initGL(gl) {
    if (glReady) return;
    dynVao = gl.createVertexArray();
    gl.bindVertexArray(dynVao);

    const meshBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf);
    gl.bufferData(gl.ARRAY_BUFFER, makeUnitBoxVerts(), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

    dynInstBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dynInstBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dynPool.byteLength, gl.DYNAMIC_DRAW);
    const stride = FLOATS_PER_INST * 4;
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 12);
    gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 2, gl.FLOAT, false, stride, 24);
    gl.vertexAttribDivisor(4, 1);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, stride, 32);
    gl.vertexAttribDivisor(5, 1);

    gl.bindVertexArray(null);
    glReady = true;
  }

  function draw(gl, customProg, customUVP, vp) {
    const count = dynCursor[0];
    if (count === 0) return 0;
    if (!glReady) initGL(gl);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynInstBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynPool.subarray(0, count * FLOATS_PER_INST));
    gl.useProgram(customProg);
    gl.uniformMatrix4fv(customUVP, false, vp);
    gl.bindVertexArray(dynVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
    gl.bindVertexArray(null);
    return 1;
  }

  // Initial population so frame 0 has all agents placed
  update(0);

  root.METROPOLIS_SIM = {
    update,
    draw,
    findNearestCar,
    findNearestTrain,
    stepPlayerCar,
    getCars: () => driveableCars,
    getTrains: () => trains,
    getStats: () => {
      let hasNaN = false;
      const n = dynCursor[0] * FLOATS_PER_INST;
      for (let i = 0; i < n; i++) {
        if (!Number.isFinite(dynPool[i])) { hasNaN = true; break; }
      }
      return {
        dynamicInstances: dynCursor[0],
        trainCount: trains.length,
        trafficCount: traffic.length,
        driveableCarCount: driveableCars.length,
        aircraftCount: aircraft.length,
        citizenCount: citizens.length,
        simTime: Number(simTime.toFixed(2)),
        hasNaN,
      };
    },
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

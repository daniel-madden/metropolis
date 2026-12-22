/**
 * METROPOLIS (1927) — v4.0 MASTERPLAN 3D DISTRICTS & S0–S2 SUBTERRANEAN LANDMARKS
 *
 * Replaces the carved polar masterplan parcels with film-accurate, instanced landmarks:
 *   - North (330°–45°, r=280–760 m): Club of the Sons S4 Terrace (+45 m), Classical Oval
 *     Stadium (400 m track + colonnade), Eternal Gardens pavilion, reflecting pool & cypresses.
 *   - West (230°–305°, r=260–680 m): Old Quarter Market Square, cruciform Gothic Cathedral
 *     with twin spires, and Rotwang's crooked medieval half-timbered house wedged against
 *     modern Weimar concrete towers.
 *   - East (65°–130°, r=260–640 m): Yoshiwara nocturnal pleasure labyrinth, narrow alleys,
 *     overhead walkways, and glowing Expressionist vertical signage.
 *   - S2 Machine Halls (-40 m): Heart Machine (Moloch) furnace/altar, flanking turbine bays,
 *     steam catwalks, and strictly 10-Hour Decimal Clock dial (10 divisions, NOT 12).
 *   - S1 Workers' City (-95 m): Brutalist tenement grid, battered S3 support crypt piers,
 *     Shift-Change Plaza with Alarm Gong & 10-Hour Shift Clock.
 *   - S0 The Catacombs (-135 m): Vaulted ossuary tunnels beneath Old Quarter leading to
 *     Maria's candlelit Chapel (stone altar, tall cross, flood spillway), linked to LIFT_C.
 *
 * Emits exclusively into METROPOLIS_KITS zero-GC instancing pools (0 extra draw calls).
 */
(function (root) {
  "use strict";

  const C = root.METROPOLIS_CONTRACT;
  if (!C) {
    throw new Error("METROPOLIS_CONTRACT is required before districts.js");
  }

  const TAU = Math.PI * 2;
  let built = false;

  // Helper: 10-Hour Decimal Clock Dial (strictly 10 divisions at 36 deg, NOT 12!)
  function buildDecimalClock10(K, cx, cy, cz, radius, facingAxis) {
    const { PAL, addBox } = K;
    const isX = facingAxis === "x"; // facing +X or +Z
    // Heavy bronze octagonal/square-framed outer casing + glowing dial face
    if (isX) {
      addBox(cx - 0.8, cy - radius, cz, 1.4, radius * 2.0, radius * 2.0, PAL.bronze, 0, 0.96);
      addBox(cx + 0.0, cy - radius * 0.88, cz, 0.5, radius * 1.76, radius * 1.76, [0.96, 0.86, 0.62], 0, 2.05);
    } else {
      addBox(cx, cy - radius, cz - 0.8, radius * 2.0, radius * 2.0, 1.4, PAL.bronze, 0, 0.96);
      addBox(cx, cy - radius * 0.88, cz + 0.0, radius * 1.76, radius * 1.76, 0.5, [0.96, 0.86, 0.62], 0, 2.05);
    }
    // Strictly 10 radial hour ticks (k = 0..9 -> 36 degrees per hour)
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);
      const tr = radius * 0.72;
      const tickLen = k % 5 === 0 ? radius * 0.22 : radius * 0.14;
      const tickW = k % 5 === 0 ? 0.55 : 0.35;
      if (isX) {
        addBox(cx + 0.45, cy + cosA * tr - tickLen * 0.5, cz + sinA * tr, 0.45, tickLen, tickW, PAL.iron, 0, 0.80);
      } else {
        addBox(cx + sinA * tr, cy + cosA * tr - tickLen * 0.5, cz + 0.45, tickW, tickLen, 0.45, PAL.iron, 0, 0.80);
      }
    }
    // Bold dark hour & minute hands + central bronze hub
    if (isX) {
      addBox(cx + 0.65, cy, cz + 1.8, 0.4, 0.7, radius * 0.58, PAL.iron, 0, 0.75);
      addBox(cx + 0.70, cy, cz, 0.45, radius * 0.66, 0.55, PAL.iron, 0, 0.75);
    } else {
      addBox(cx + 1.8, cy, cz + 0.65, radius * 0.58, 0.7, 0.4, PAL.iron, 0, 0.75);
      addBox(cx, cy, cz + 0.70, 0.55, radius * 0.66, 0.45, PAL.iron, 0, 0.75);
    }
  }

  // ---------------------------------------------------------------------------
  // 1. NORTH DISTRICT — CLUB OF THE SONS, STADIUM & ETERNAL GARDENS (S4 +45 m)
  // ---------------------------------------------------------------------------
  function buildNorthClubAndGardens(K) {
    const { PAL, addBox, addCyl, addTaper, addBeam } = K;
    const ty = 45.0; // Terraced S4 plateau elevation

    // Massive terraced S4 stone plateau & retaining buttress wall
    addBox(42, 0, -615, 290, ty, 330, PAL.limestone, 0, 0.90);
    addBox(42, ty - 1.2, -615, 294, 1.4, 334, PAL.paleStone, 0, 1.02);
    // Retaining buttress pilasters along south terrace face
    for (let ix = -85; ix <= 170; ix += 24) {
      addBox(ix, 0, -448, 6.0, ty, 10.0, PAL.concrete, 0, 0.94);
    }

    // Grand cascading ceremonial staircase from S3 (0 m, z=-396) up to S4 (+45 m, z=-450)
    const steps = 24;
    for (let s = 0; s < steps; s++) {
      const f = s / steps;
      const sy = f * ty;
      const sz = -398 - f * 52;
      addBox(36, 0, sz, 48.0, sy + 1.9, 3.2, s % 2 === 0 ? PAL.paleStone : PAL.limestone, 0, 0.98);
    }
    // Flanking monumental stair cheek walls
    addBox(10, 0, -424, 4.5, ty + 2.5, 56, PAL.paleStone, 0, 1.02);
    addBox(62, 0, -424, 4.5, ty + 2.5, 56, PAL.paleStone, 0, 1.02);

    // OVAL CLASSICAL STADIUM (centered at (50, -700), y = +45 m)
    const stX = 50, stZ = -700;
    const rx = 88, rz = 50;
    // Sunken 400 m oval running track surface & green infield
    addCyl(stX, ty - 0.1, stZ, 44, 0.3, [0.22, 0.30, 0.20], 0.85);
    addBox(stX, ty + 0.05, stZ, 124, 0.25, 68, [0.46, 0.38, 0.30], 0, 0.88);
    addBox(stX, ty + 0.15, stZ, 92, 0.25, 42, [0.20, 0.28, 0.19], 0, 0.86);

    // 36-column classical colonnade ring + tiered spectator seating around oval
    const cols = 36;
    for (let i = 0; i < cols; i++) {
      const a = (i / cols) * TAU;
      const cx = stX + Math.cos(a) * rx;
      const cz = stZ + Math.sin(a) * rz;
      const yaw = Math.atan2(Math.cos(a), Math.sin(a));
      // 3 stepped spectator seating tiers
      for (let t = 0; t < 3; t++) {
        const sr = 0.82 + t * 0.06;
        addBox(stX + Math.cos(a) * (rx * sr), ty, stZ + Math.sin(a) * (rz * sr), 12.5, 3.5 + t * 3.8, 5.2, PAL.limestone, yaw, 0.96);
      }
      // Fluted classical column + entablature capital
      addCyl(cx, ty + 10.5, cz, 1.85, 16.5, PAL.paleStone, 1.04);
      addBox(cx, ty + 27.0, cz, 14.5, 3.4, 5.2, PAL.paleStone, yaw, 1.06);
    }

    // ETERNAL GARDENS (centered at (32, -545), y = +45 m)
    const egX = 32, egZ = -545;
    // Reflecting pool (dark mirror water + pale stone coping) & central fountain
    addBox(egX, ty + 0.1, egZ, 54, 0.65, 28, PAL.paleStone, 0, 1.02);
    addBox(egX, ty + 0.45, egZ, 48, 0.4, 22, [0.10, 0.14, 0.18], 0, 0.68);
    addCyl(egX, ty + 0.6, egZ, 5.5, 2.2, PAL.paleStone, 1.04);
    addTaper(egX, ty + 2.8, egZ, 2.4, 7.5, [0.85, 0.90, 0.96], 2.05); // Glowing fountain plume

    // Domed Conservatory Pavilion on the west edge of the Eternal Gardens
    const pavX = egX - 58, pavZ = egZ;
    addCyl(pavX, ty, pavZ, 24, 1.8, PAL.paleStone, 1.02);
    addCyl(pavX, ty + 1.8, pavZ, 20, 16, PAL.recessGlass, 0.62);
    addTaper(pavX, ty + 17.8, pavZ, 20.5, 12, PAL.paleStone, 1.04);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      addCyl(pavX + Math.cos(a) * 21.5, ty + 1.8, pavZ + Math.sin(a) * 21.5, 1.2, 16.2, PAL.paleStone, 1.04);
    }

    // Symmetrical Cypress Tree Groves (tapered dark botanical spires)
    for (let row = -1; row <= 1; row += 2) {
      for (let i = 0; i < 8; i++) {
        const tx = egX - 42 + i * 16;
        const tz = egZ + row * 28;
        addCyl(tx, ty, tz, 1.4, 1.2, PAL.limestone, 0.95);
        addTaper(tx, ty + 1.2, tz, 2.4, 14.5 + (i % 3) * 2.5, [0.14, 0.20, 0.14], 0.82);
      }
    }

    // LIFT_B Bronze Express Kiosk at (36, -640) on S4 (+45 m)
    addBox(36, ty, -640, 11, 14, 11, PAL.bronze, 0, 1.0);
    addBox(36, ty + 2.5, -640, 9.2, 8.5, 11.4, [1.0, 0.88, 0.62], 0, 3.5);
    addBeam([36, -40, -640], [36, ty, -640], 4.2, 4.2, PAL.steel, 0.85);
  }

  // ---------------------------------------------------------------------------
  // 2. WEST DISTRICT — OLD QUARTER, GOTHIC CATHEDRAL & ROTWANG'S HOUSE (S3 0 m)
  // ---------------------------------------------------------------------------
  function buildWestOldQuarter(K) {
    const { PAL, addBox, addCyl, addTaper, addGable } = K;

    // Old Market Square cobblestone plaza (-395, -245)
    addBox(-410, -0.15, -245, 195, 0.45, 145, PAL.warmSand, 0, 0.86);

    // GOTHIC CATHEDRAL (-475, -245) — Cruciform nave, steep roof, twin western spires (+118 m)
    const cx = -475, cz = -245;
    // Main nave (east-west) & crossing transept (north-south)
    addBox(cx, 0, cz, 66, 44, 26, PAL.warmSand, 0, 0.94);
    addGable(cx, 44, cz, 28, 18, 66, PAL.slate, Math.PI * 0.5, 0.86);
    addBox(cx - 4, 0, cz, 24, 42, 56, PAL.warmSand, 0, 0.94);
    addGable(cx - 4, 42, cz, 26, 16, 56, PAL.slate, 0, 0.86);
    // Crossing lantern flèche spire
    addTaper(cx - 4, 58, cz, 4.5, 36, PAL.paleStone, 1.04);

    // Flying buttress ranks along north & south nave walls
    for (let i = -24; i <= 24; i += 8) {
      for (const s of [-1, 1]) {
        addBox(cx + i, 0, cz + s * 17.0, 2.4, 34, 6.2, PAL.limestone, 0, 0.96);
        addTaper(cx + i, 34, cz + s * 18.0, 1.6, 10, PAL.paleStone, 1.02);
      }
    }

    // Twin Monumental Gothic Spires facing Old Market Square (+X east front)
    const frontX = cx + 30;
    for (const s of [-1, 1]) {
      const sz = cz + s * 11.5;
      addBox(frontX, 0, sz, 13, 66, 13, PAL.warmSand, 0, 0.96);
      addBox(frontX, 66, sz, 10.5, 16, 10.5, PAL.limestone, 0, 1.0);
      addTaper(frontX, 82, sz, 5.2, 36, PAL.paleStone, 1.06); // Reaches +118 m
    }
    // Triple pointed Gothic portal & Rose Window facing Old Market Square
    addBox(frontX + 6.8, 0, cz, 2.2, 16, 13, PAL.darkStone, 0, 0.62);
    addGable(frontX + 7.2, 16, cz, 14, 10, 2.6, PAL.paleStone, Math.PI * 0.5, 1.04);
    addBox(frontX + 6.8, 28, cz, 1.8, 13, 13, PAL.limestone, 0, 0.98);
    addBox(frontX + 7.2, 30, cz, 1.4, 9.5, 9.5, [0.98, 0.78, 0.44], 0, 3.4); // Glowing rose window at night

    // Medieval half-timbered guildhouses framing Old Market Square
    const guildSpots = [
      [-405, -305, 22, 18, 16, 0.04],
      [-375, -308, 20, 21, 16, -0.05],
      [-345, -302, 22, 17, 15, 0.03],
      [-405, -182, 24, 19, 16, -0.04],
      [-370, -184, 20, 22, 15, 0.06],
      [-340, -186, 22, 17, 16, -0.02],
    ];
    for (const [gx, gz, gw, gh, gd, rot] of guildSpots) {
      addBox(gx, 0, gz, gw, gh, gd, PAL.warmSand, rot, 0.88);
      addGable(gx, gh, gz, gw + 1.5, 9.5, gd + 1.5, PAL.darkStone, rot, 0.78);
    }

    // LIFT_C Gothic Stone Bell-Tower Shaft at (-380, -240) linking S0 <-> S1 <-> S3
    addBox(-380, 0, -240, 11, 18, 11, PAL.limestone, 0, 0.98);
    addGable(-380, 18, -240, 12.5, 8.0, 12.5, PAL.slate, 0, 0.88);
    addBox(-380, 2.2, -240, 9.0, 8.0, 11.4, [1.0, 0.86, 0.58], 0, 3.5);

    // ROTWANG'S HOUSE (-294, -262) — Crooked medieval half-timbered house wedged right against Weimar skyscrapers!
    const rx = -294, rz = -262;
    const rRot = 0.16;
    // Heavy dark stone cellar foundation & crooked half-timbered main house
    addBox(rx, 0, rz, 18, 11, 15, PAL.darkStone, rRot, 0.76);
    addBox(rx + 0.5, 11, rz - 0.3, 19.5, 8.5, 16.5, PAL.warmSand, rRot, 0.84); // Overhanging medieval upper story
    addGable(rx + 0.5, 19.5, rz - 0.3, 21.0, 11.5, 17.5, PAL.slate, rRot, 0.72); // Steep medieval gable (+31 m)
    // Dark half-timber cross-beams & crooked tall chimney
    addBox(rx - 5.5, 16, rz + 4.5, 2.8, 16, 2.8, PAL.darkStone, rRot, 0.74);
    addBox(rx + 0.8, 13.5, rz + 7.8, 3.6, 3.8, 1.2, [1.0, 0.82, 0.48], rRot, 3.4); // Glowing attic window
    // Secret cellar stair hood leading down toward S0 Catacombs
    addBox(rx - 10.5, 0, rz + 4.0, 5.5, 4.2, 6.5, PAL.darkStone, rRot, 0.72);

    // Dramatic Architectural Clash: Towering Weimar Art Deco concrete monoliths pressing right behind Rotwang's cottage!
    addBox(-258, 0, -288, 28, 165, 28, PAL.recessGlass, 0, 0.58);
    addBox(-258, 165, -288, 22, 32, 22, PAL.concrete, 0, 0.92);
    addBox(-262, 0, -234, 26, 148, 26, PAL.recessGlass, 0, 0.58);
    addBox(-262, 148, -234, 20, 26, 20, PAL.concrete, 0, 0.92);
  }

  // ---------------------------------------------------------------------------
  // 3. EAST DISTRICT — YOSHIWARA NOCTURNAL PLEASURE QUARTER (S3 0 m)
  // ---------------------------------------------------------------------------
  function buildEastYoshiwara(K) {
    const { PAL, addBox, addCyl, addTaper } = K;
    const yx = 420, yz = -210;

    // Dark obsidian stone street deck across Yoshiwara canyon
    addBox(yx, -0.15, yz, 175, 0.42, 165, PAL.darkStone, 0, 0.72);

    // YOSHIWARA CLUB TEMPLE FACADE (centerpiece at (435, -210))
    addBox(442, 0, -210, 38, 48, 46, PAL.darkStone, 0, 0.78);
    addBox(442, 48, -210, 30, 22, 36, PAL.bronze, 0, 0.94);
    addTaper(442, 70, -210, 16, 18, PAL.paleStone, 1.02);
    // Glowing Expressionist vertical signage blades & incandescent portal
    addBox(422, 0, -210, 2.2, 14, 18, [1.0, 0.78, 0.42], 0, 3.7);
    for (const dz of [-14, 14]) {
      addBox(421, 14, -210 + dz, 1.8, 36, 3.2, [1.0, 0.84, 0.52], 0, 3.8);
    }

    // Dense nocturnal blocks separated by narrow 9 m high-contrast alleys
    const blocks = [
      [355, -255, 28, 72, 28],
      [392, -262, 26, 86, 26],
      [435, -268, 30, 94, 28],
      [475, -256, 28, 78, 28],
      [355, -165, 28, 68, 28],
      [392, -158, 26, 82, 26],
      [435, -152, 30, 90, 28],
      [475, -164, 28, 74, 28],
    ];
    for (const [bx, bz, bw, bh, bd] of blocks) {
      addBox(bx, 0, bz, bw, 12, bd, PAL.darkStone, 0, 0.78);
      addBox(bx, 12, bz, bw, bh - 12, bd, PAL.recessGlass, 0, 0.58);
      addBox(bx, bh, bz, bw + 0.8, 1.8, bd + 0.8, PAL.bronze, 0, 0.96);
      // Glowing nocturnal storefront strip & vertical neon-style Expressionist blade
      addBox(bx, 2.0, bz + (bz < -210 ? bd * 0.5 + 0.3 : -bd * 0.5 - 0.3), bw * 0.65, 5.2, 0.6, [1.0, 0.80, 0.48], 0, 3.5);
    }

    // Overhead enclosed nocturnal pedestrian walkways bridging the narrow alleys
    for (const wx of [365, 405]) {
      addBox(wx, 18, -210, 6.5, 4.2, 68, PAL.iron, 0, 0.84);
      addBox(wx, 19.2, -210, 6.9, 1.4, 62, [1.0, 0.84, 0.52], 0, 3.4);
    }

    // LIFT_D Industrial-Nocturnal Kiosk at (390, -225) linking S2 <-> S3
    addCyl(390, 0, -225, 6.2, 16, PAL.bronze, 0.98);
    addBox(390, 2.5, -225, 13.0, 7.5, 4.5, [1.0, 0.84, 0.52], 0, 3.5);
  }

  // ---------------------------------------------------------------------------
  // 4. STACKED SUBTERRANEAN STRATA — S2 (-40 m), S1 (-95 m), S0 (-135 m)
  // ---------------------------------------------------------------------------
  function buildSubterraneanMasterplan(K) {
    const { PAL, addBox, addCyl, addTaper, addBeam } = K;

    // --- S2 MACHINE HALLS (y = -40 m, centered beneath Babel (0, -260)) ---
    const s2Y = -40.0;
    addCyl(0, s2Y - 1.6, -260, 420, 1.6, PAL.industrial, 0.72); // Continuous S2 floor deck linking LIFT_A/B/D
    addCyl(0, s2Y + 26.0, -260, 120, 2.2, PAL.darkStone, 0.54); // Heavy vault ceiling above Heart Machine

    // Monumental Heart Machine (Moloch) Furnace Altar & Stepped Sacrificial Stairs at (0, -40, -260)
    addBox(0, s2Y, -260, 42, 4.0, 42, PAL.iron, 0, 0.84);
    addBox(0, s2Y + 4.0, -260, 30, 18.0, 24, PAL.darkStone, 0, 0.76);
    // Glowing Moloch furnace mouth + twin industrial horns
    addBox(0, s2Y + 6.5, -247.5, 14.0, 10.5, 2.2, [1.0, 0.52, 0.16], 0, 2.45);
    addBox(-11, s2Y + 4.0, -252, 5.5, 21.0, 7.5, PAL.steel, 0, 0.92);
    addBox(11, s2Y + 4.0, -252, 5.5, 21.0, 7.5, PAL.steel, 0, 0.92);
    for (let st = 0; st < 8; st++) {
      addBox(0, s2Y + st * 0.65, -234 - st * 1.4, 18.0, 0.7, 1.8, PAL.iron, 0, 0.88);
    }

    // Flanking Dynamo / Turbine Bays (East & West) + Overhead Steam Catwalks (y = -24 m)
    for (const sgn of [-1, 1]) {
      for (let j = -1; j <= 1; j++) {
        addCyl(sgn * 34, s2Y, -260 + j * 22, 6.2, 14.0, PAL.bronze, 0.94);
        addCyl(sgn * 34, s2Y + 14.0, -260 + j * 22, 7.2, 1.8, PAL.portalTrim, 1.06);
      }
      addBox(sgn * 26, s2Y + 16.0, -260, 6.0, 0.9, 86.0, PAL.steel, 0, 0.90);
    }
    addBox(0, s2Y + 16.0, -230, 58.0, 0.9, 5.5, PAL.steel, 0, 0.90);

    // 10-HOUR DECIMAL CLOCK DIAL (strictly 10 divisions, NOT 12!) in West Dynamo Bay (-54, -27, -260)
    buildDecimalClock10(K, -54, s2Y + 13.0, -260, 9.2, "x");

    // --- S1 WORKERS' CITY (y = -95 m, extending from Babel to LIFT_C at (-380, -240)) ---
    const s1Y = -95.0;
    addCyl(0, s1Y - 1.6, -260, 430, 1.6, PAL.darkStone, 0.66); // Continuous S1 crypt floor
    addBox(-190, s1Y + 21.0, -245, 420, 2.2, 180, PAL.darkStone, 0, 0.48); // Crushing low concrete ceiling

    // Massive structural concrete crypt piers supporting S3 + identical brutalist tenement grid
    for (let px = -340; px <= -40; px += 60) {
      for (const pz of [-295, -195]) {
        addBox(px, s1Y, pz, 12, 22, 12, PAL.concrete, 0, 0.80); // Massive S3 support pier
        addBox(px + 28, s1Y, pz, 22, 19, 16, PAL.darkStone, 0, 0.70); // Identical brutalist tenement block
      }
    }
    // Shift-Change Plaza at (0, -95, -218) (LIFT_A): Bronze Alarm Gong + 10-Hour Shift Clock
    addBox(0, s1Y, -218, 28, 0.4, 28, PAL.concrete, 0, 0.82);
    addBox(-4.5, s1Y, -206, 1.4, 8.5, 1.4, PAL.iron, 0, 0.92);
    addBox(4.5, s1Y, -206, 1.4, 8.5, 1.4, PAL.iron, 0, 0.92);
    addBox(0, s1Y + 8.0, -206, 10.5, 1.2, 1.6, PAL.iron, 0, 0.94);
    addCyl(0, s1Y + 4.0, -206, 2.6, 0.6, PAL.portalTrim, 1.12); // Alarm Gong
    buildDecimalClock10(K, 0, s1Y + 13.0, -236, 5.2, "z");

    // --- S0 THE CATACOMBS (y = -135 m, beneath Old Quarter, linked to LIFT_C at (-380, -240)) ---
    const s0Y = -135.0;
    // Vaulted stone ossuary floor & low tunnel ceiling spanning LIFT_C (-380) to Maria's Chapel (-332)
    addBox(-345, s0Y - 1.4, -240, 150, 1.4, 96, PAL.darkStone, 0, 0.64);
    addBox(-345, s0Y + 13.5, -240, 150, 2.0, 96, PAL.darkStone, 0, 0.46);

    // Vaulted stone ossuary tunnel arches & bone-niche alcoves running west -> east
    for (let tx = -396; tx <= -286; tx += 12) {
      for (const s of [-1, 1]) {
        // Rough monolithic stone pillars & side ossuary niche walls
        addBox(tx, s0Y, -240 + s * 14.5, 3.2, 13.5, 3.6, PAL.warmSand, 0, 0.72);
        addBox(tx + 6, s0Y, -240 + s * 18.0, 9.0, 13.5, 2.5, PAL.darkStone, 0, 0.62);
      }
      // Low vaulted ceiling stone rib arch
      addBox(tx, s0Y + 11.8, -240, 2.6, 2.2, 32.0, PAL.warmSand, 0, 0.70);
    }

    // MARIA'S CHAPEL at (-332, -135, -240): Stone altar, tall candlelit cross, flood spillway
    const chX = -326, chZ = -240;
    // Stepped stone sanctuary dais & rough altar block
    addBox(chX, s0Y, chZ, 16, 1.0, 18, PAL.warmSand, 0, 0.80);
    addBox(chX + 3, s0Y + 1.0, chZ, 4.0, 1.8, 7.5, PAL.limestone, 0, 0.90);
    // Tall iconic Catacombs Cross behind the altar
    addBox(chX + 7.5, s0Y + 1.0, chZ, 1.2, 10.5, 1.4, PAL.paleStone, 0, 0.98);
    addBox(chX + 7.5, s0Y + 7.6, chZ, 1.2, 1.4, 6.8, PAL.paleStone, 0, 0.98);
    // Warm flickering candlelight clusters around Maria's altar & cross (always-on emissive cavity 2.35)
    const candleOffsets = [
      [1.2, 2.9, -2.6], [1.2, 2.9, -1.2], [1.2, 2.9, 1.2], [1.2, 2.9, 2.6],
      [5.8, 1.2, -4.5], [5.8, 1.2, 4.5], [-4.5, 0.3, -6.0], [-4.5, 0.3, 6.0],
      [-14.0, 0.3, -8.5], [-14.0, 0.3, 8.5], [-26.0, 0.3, -8.5], [-26.0, 0.3, 8.5],
    ];
    for (const [dx, dy, dz] of candleOffsets) {
      addCyl(chX + dx, s0Y + dy, chZ + dz, 0.35, 0.85, [1.0, 0.78, 0.36], 2.35);
    }
    // Sunken stone flood spillway channel along south catacombs edge
    addBox(-345, s0Y - 0.3, -221, 130, 0.45, 5.5, [0.10, 0.14, 0.18], 0, 0.65);

    // LIFT_C vertical stone-iron shaft indicator in S0 at (-380, -135, -240)
    addBeam([-380, s0Y, -240], [-380, 0, -240], 4.2, 4.2, PAL.steel, 0.82);
    addBox(-380, s0Y + 1.5, -240, 6.2, 5.5, 6.2, [1.0, 0.82, 0.46], 0, 2.2);
  }

  function buildDistricts(K) {
    if (built) return;
    built = true;
    buildNorthClubAndGardens(K);
    buildWestOldQuarter(K);
    buildEastYoshiwara(K);
    buildSubterraneanMasterplan(K);
  }

  root.METROPOLIS_DISTRICTS = {
    buildDistricts,
    decimalClockDivisions: 10,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

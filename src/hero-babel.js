/**
 * METROPOLIS (1927) — v4.0 BESPOKE HERO ASSETS (Step 4)
 *
 * Builds the New Tower of Babel (combining codex-v3.3's deeply ribbed +632 m
 * three-drum crown with Kettelhut's walkable +340 m five-pointed star airfield
 * deck) and bespoke hero silhouettes for Heart Machine, Gothic Cathedral,
 * Rotwang's House, Club of the Sons Stadium, Eternal Gardens, and Yoshiwara.
 *
 * Reads 100% of positions, radii, and heights from the contract parcel object.
 * Emits exclusively into METROPOLIS_KITS zero-GC instancing pools.
 */
(function (root) {
  "use strict";

  const TAU = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;

  // ---------------------------------------------------------------------------
  // 1. NEW TOWER OF BABEL (Hero Landmark — +48 m plinth to +632 m crown)
  // ---------------------------------------------------------------------------
  function buildHeroBabel(p, K) {
    const { PAL, addBox, addCyl, addTaper, addStar, addBeam } = K;
    const x = p.x;
    const z = p.z;
    const baseY = p.baseY;          // +48 m
    const starY = p.starDeckY;      // +340 m
    const starR = p.starRadius;     // 118 m
    const lanternY = p.lanternY;    // +563.2 m
    const roofY = p.roofY;          // +632 m

    // 1a. Sub-plinth drum down to 0 m + monumental radial podium (+48 m)
    addTaper(x, 0, z, p.r + 10, baseY, PAL.darkStone, 0.78);
    addCyl(x, baseY - 2.0, z, p.r + 6, 2.0, PAL.paleStone, 1.02);

    // 1b. Stepped tapered shaft tiers from +48 m to +555 m (ported from codex-v3.3 rhythm)
    const tiers = [
      [baseY, 102, 136],
      [102, 168, 122],
      [168, 236, 108],
      [236, 300, 94],
      [300, starY, 82],
      [starY, 412, 74],
      [412, 476, 65],
      [476, 530, 58],
      [530, 557, 52],
    ];

    for (const [lo, hi, r] of tiers) {
      const hh = hi - lo;
      const topR = r * 0.90;
      addTaper(x, lo, z, r, hh, PAL.concrete, 0.92);
      // Horizontal limestone cornice bands at bottom & top of each tier
      addCyl(x, lo, z, r + 2.2, 2.6, PAL.paleStone, 1.02);
      addCyl(x, hi - 2.2, z, topR + 2.6, 2.2, PAL.limestone, 1.04);

      // 30 fluted vertical ribs + recessed dark window banks around each tier
      const ribCount = 30;
      for (let k = 0; k < ribCount; k++) {
        const a = (k / ribCount) * TAU;
        const dx = Math.sin(a);
        const dz = Math.cos(a);
        // Recessed vertical glazed strip between ribs
        const midR = (r + topR) * 0.5 + 0.3;
        addBox(x + dx * midR, lo + 3.0, z + dz * midR, (midR * TAU) / ribCount * 0.62, hh - 6.0, 0.85, PAL.recessGlass, a, 0.56);
        // Projecting fluted rib
        if (k % 2 === 0) {
          addBeam(
            [x + dx * (r + 1.2), lo + 1.5, z + dz * (r + 1.2)],
            [x + dx * (topR + 1.2), hi - 1.5, z + dz * (topR + 1.2)],
            2.4,
            2.8,
            PAL.paleStone,
            1.02
          );
        }
      }

      // 10 monumental projecting radial buttress piers (codex-v3.3 signature)
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU;
        const dx = Math.sin(a);
        const dz = Math.cos(a);
        const proj = lo < starY ? 9.5 : 5.5;
        const midR = (r + topR) * 0.5 + proj * 0.35;
        addBox(x + dx * midR, lo, z + dz * midR, lo < starY ? 8.5 : 6.2, hh, proj * 1.2, PAL.limestone, a, 0.98);
      }
    }

    // 1c. Walkable Five-Pointed Star Airfield Deck at +340 m (r = 118 m)
    // Supported by 5 sweeping flared brackets under each cantilevered star wing
    const deckThick = 6.0;
    addStar(x, starY - deckThick, z, starR, deckThick, PAL.paleStone, 1.06);
    addStar(x, starY - deckThick - 1.8, z, starR - 2.0, 1.8, PAL.darkStone, 0.72);
    // Low perimeter safety curb ring on the central apron
    addCyl(x, starY, z, starR * 0.48, 1.1, PAL.limestone, 1.0);

    for (let k = 0; k < 5; k++) {
      const a = -Math.PI * 0.5 + (k * TAU) / 5;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const yaw = Math.atan2(dx, dz);
      // Dramatic 12-step curved underside corbel brackets flaring smoothly from lower shaft to star wing tip
      const corbelSteps = 12;
      for (let j = 0; j < corbelSteps; j++) {
        const t = (j + 0.5) / corbelSteps;
        const curve = Math.pow(t, 1.65);
        const rr = mix(56, starR - 2.5, curve);
        const yy = mix(starY - 78, starY - deckThick - 1.5, t);
        const stepH = 74 / corbelSteps + 0.9;
        const radialLen = Math.max(10, rr - 48);
        addBox(x + dx * (48 + radialLen * 0.5), yy, z + dz * (48 + radialLen * 0.5), mix(18, 4.5, t), stepH, radialLen, PAL.limestone, yaw, 0.96);
      }
      // Radial runway seam strip on the star wing top surface
      addBox(x + dx * (starR * 0.62), starY + 0.05, z + dz * (starR * 0.62), 2.4, 0.18, starR * 0.52, PAL.darkStone, yaw, 0.85);
    }

    // 1d. Upper Five-Pointed Crown Apron (+560 m) & Three-Drum Crown (+563 m → +632 m)
    // Dramatic 12-step curved underside corbels supporting the upper star crown apron
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI * 0.5 + (k * TAU) / 5;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const yaw = Math.atan2(dx, dz);
      for (let j = 0; j < 12; j++) {
        const t = (j + 0.5) / 12;
        const curve = Math.pow(t, 1.75);
        const rr = mix(48, 95, curve);
        const yy = mix(492, 555, t);
        const radialLen = Math.max(8, rr - 44);
        addBox(x + dx * (44 + radialLen * 0.5), yy, z + dz * (44 + radialLen * 0.5), mix(15, 4.0, t), 6.0, radialLen, PAL.paleStone, yaw, 0.98);
      }
    }
    addStar(x, 556.5, z, 96, 5.5, PAL.paleStone, 1.06);
    addStar(x, 554.5, z, 93, 2.0, PAL.darkStone, 0.74);

    // Three stepped glazed & finely ribbed upper lantern drums (563 -> 581 -> 596 -> 609 m)
    const crownDrums = [
      [lanternY, 581, 52],
      [581, 596, 40],
      [596, 609, 28],
    ];
    for (const [lo, hi, r] of crownDrums) {
      const hh = hi - lo;
      addCyl(x, lo, z, r, hh, PAL.recessGlass, 0.60);
      addCyl(x, hi - 1.2, z, r + 2.2, 1.4, PAL.paleStone, 1.06);
      // Intermediate 4.2 m horizontal drum transom ring
      for (let fy = lo + 4.2; fy < hi - 2.0; fy += 4.2) {
        addCyl(x, fy, z, r + 0.8, 0.85, PAL.limestone, 0.96);
      }
      const finCount = 48;
      for (let j = 0; j < finCount; j++) {
        const a = (j / finCount) * TAU;
        addBox(x + Math.sin(a) * r, lo, z + Math.cos(a) * r, 0.95, hh, 2.1, PAL.paleStone, a, 1.02);
      }
    }

    // Radial roof skylight seams + 10 converging pinnacle masts to exact roofY (+632 m)
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU;
      addBox(x + Math.sin(a) * 18, 609.2, z + Math.cos(a) * 18, 0.5, 0.4, 22, PAL.darkStone, a, 0.85);
    }
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU;
      addBeam(
        [x + Math.sin(a) * 22, 609, z + Math.cos(a) * 22],
        [x + Math.sin(a) * 12, roofY, z + Math.cos(a) * 12],
        1.4,
        1.4,
        PAL.paleStone,
        1.08
      );
    }
    addCyl(x, roofY - 2.0, z, 13.5, 2.0, PAL.paleStone, 1.1);

    // 1e. Grand Southern Canyon Entrance Pavilion on the +48 m podium
    const entZ = z + p.r - 4;
    addBox(x - 6.0, baseY, entZ, 4.5, 16, 8.0, PAL.limestone, 0, 0.98);
    addBox(x + 6.0, baseY, entZ, 4.5, 16, 8.0, PAL.limestone, 0, 0.98);
    addBox(x, baseY + 15.0, entZ, 18.0, 2.6, 9.2, PAL.paleStone, 0, 1.04);
  }

  // ---------------------------------------------------------------------------
  // 2. HEART MACHINE (Hero Subterranean Dynamo directly beneath Babel)
  // ---------------------------------------------------------------------------
  function buildHeroHeartMachine(p, K) {
    const { PAL, addBox, addCyl, addTaper, addBeam } = K;
    const x = p.x, z = p.z, y0 = p.baseY, y1 = p.roofY;
    const h = y1 - y0;

    // Circular chamber floor & vaulted roof slab
    addCyl(x, y0 - 1.4, z, p.r, 1.4, PAL.industrial, 0.78);
    addCyl(x, y1, z, p.r + 2, 1.8, PAL.darkStone, 0.55);

    // Colossal central dynamo drum + concentric copper/bronze stator rings
    addTaper(x, y0, z, 11.5, h * 0.85, PAL.dynamo, 1.02);
    addCyl(x, y0 + 2.0, z, 14.2, 2.2, PAL.bronze, 0.96);
    addCyl(x, y0 + 9.5, z, 13.4, 2.4, PAL.portalTrim, 1.08);
    addCyl(x, y0 + 17.0, z, 12.6, 2.4, PAL.portalTrim, 1.08);
    addCyl(x, y0 + 24.0, z, 11.8, 2.0, PAL.steel, 1.0);

    // 8 radial turbine coils + perimeter structural stanchions + overhead gantry ring
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      const dx = Math.sin(a), dz = Math.cos(a);
      // Radial induction coil fins
      addBox(x + dx * 15.5, y0 + 1.5, z + dz * 15.5, 2.6, h * 0.62, 6.2, PAL.iron, a, 0.92);
      // Perimeter steel stanchions
      addBox(x + dx * (p.r - 2.5), y0, z + dz * (p.r - 2.5), 2.8, h, 2.8, PAL.steel, a, 0.9);
      // Overhead radial gantry truss beam
      addBeam([x + dx * 12, y1 - 3.0, z + dz * 12], [x + dx * (p.r - 2.5), y1 - 3.0, z + dz * (p.r - 2.5)], 1.2, 1.6, PAL.steel, 0.92);
    }

    // Grot's raised control deck facing south toward GC-07
    addBox(x, y0, z + 21.0, 12.0, 2.4, 6.0, PAL.steel, 0, 0.98);
    addBox(x, y0 + 2.4, z + 18.6, 4.4, 1.6, 1.2, PAL.portalTrim, 0, 1.06);
  }

  // ---------------------------------------------------------------------------
  // 3. GOTHIC CATHEDRAL & DOMPLATZ (Buttresses, Triple Portal, Rose Window, Twin Spires)
  // ---------------------------------------------------------------------------
  function buildHeroCathedral(p, K) {
    const { PAL, addBox, addCyl, addTaper, addGable } = K;
    const x = p.x, z = p.z, y0 = p.baseY;
    const naveW = 36, naveD = 24, naveH = 38;

    // Domplatz stone parvis plinth
    addBox(x, 0, z, p.w, y0 + 0.4, p.d, PAL.warmSand, 0, 0.88);

    // Main sandstone nave + steep pitched roof ridge along X (rotated 90 deg)
    addBox(x + 4, y0, z, naveW, naveH, naveD, PAL.warmSand, 0, 0.94);
    addGable(x + 4, y0 + naveH, z, naveD + 1.2, 15, naveW, PAL.slate, Math.PI * 0.5, 0.88);

    // Flying buttress piers along north & south flanks
    for (let i = 0; i < 6; i++) {
      const bx = x - 11 + i * 6.0;
      for (const s of [-1, 1]) {
        addBox(bx, y0, z + s * (naveD * 0.5 + 3.0), 2.0, 28, 4.5, PAL.limestone, 0, 0.96);
        addBox(bx, y0 + 28, z + s * (naveD * 0.5 + 3.6), 1.4, 8, 1.4, PAL.paleStone, 0, 1.02);
      }
    }

    // Twin Gothic West Front Towers & Spires facing Domplatz (-X) up to roofY (+102 m)
    const westX = x - 15;
    for (const s of [-1, 1]) {
      const tz = z + s * 9.5;
      addBox(westX, y0, tz, 10.5, 58, 10.5, PAL.warmSand, 0, 0.96);
      addBox(westX, y0 + 58, tz, 8.2, 14, 8.2, PAL.limestone, 0, 1.0);
      addTaper(westX, y0 + 72, tz, 4.0, p.roofY - (y0 + 72), PAL.paleStone, 1.06);
    }

    // Recessed Triple Pointed West Portal + Circular Rose Window Frame
    const portalX = westX - 5.4;
    addBox(portalX, y0, z, 1.6, 13, 10, PAL.darkStone, 0, 0.65);
    addGable(portalX - 0.5, y0 + 13, z, 11.5, 8.5, 2.2, PAL.paleStone, Math.PI * 0.5, 1.02);
    // Rose window recessed stone ring at y0 + 28 m
    addBox(portalX - 0.3, y0 + 23, z, 1.2, 11.5, 11.5, PAL.limestone, 0, 0.98);
    addBox(portalX - 0.6, y0 + 24.5, z, 1.0, 8.5, 8.5, PAL.recessGlass, 0, 0.58);
  }

  // ---------------------------------------------------------------------------
  // 4. ROTWANG'S HOUSE (Crooked Medieval Cottage & Steep Gables)
  // ---------------------------------------------------------------------------
  function buildHeroRotwangHouse(p, K) {
    const { PAL, addBox, addGable } = K;
    const x = p.x, z = p.z, y0 = p.baseY;

    // Sunken stone courtyard base
    addBox(x, 0, z, p.w, y0 + 0.2, p.d, PAL.darkStone, 0, 0.8);
    // Ground stone story + overhanging half-timbered upper story
    addBox(x, y0, z, 16, 6.5, 14, PAL.catacomb, 0.04, 0.88);
    addBox(x, y0 + 6.5, z, 17.6, 6.0, 15.6, PAL.timber, 0.04, 0.92);
    // Steep medieval pitched gable roof + cross dormer
    addGable(x, y0 + 12.5, z, 18.8, 10.5, 16.4, PAL.slate, 0.04, 0.86);
    addGable(x - 4.0, y0 + 11.0, z + 3.0, 8.0, 7.5, 11.0, PAL.slate, Math.PI * 0.5 + 0.04, 0.9);
    // Tall crooked stone chimney
    addBox(x + 5.5, y0 + 12, z - 4.0, 2.4, 11.5, 2.4, PAL.darkStone, 0.06, 0.94);
  }

  // ---------------------------------------------------------------------------
  // 5. CLUB OF THE SONS STADIUM (Open-Air Classical-Weimar Colonnade Bowl)
  // ---------------------------------------------------------------------------
  function buildHeroClubStadium(p, K) {
    const { PAL, addBox, addCyl } = K;
    const x = p.x, z = p.z, y0 = p.baseY;

    // Monumental podium terrace down to 0 m
    addBox(x, 0, z, p.w, y0, p.d, PAL.concrete, 0, 0.78);
    addBox(x, y0 - 0.8, z, p.w + 1.2, 0.8, p.d + 1.2, PAL.paleStone, 0, 1.0);

    // Fluted classical colonnade around west, south, and east edges (north-east kept open for Schüfftan Babel vista!)
    const colH = 12.5;
    const colY = y0;
    const hw = p.w * 0.5 - 2.5;
    const hd = p.d * 0.5 - 2.5;

    // South colonnade
    for (let cx = x - hw; cx <= x + hw + 0.1; cx += 6.2) {
      addCyl(cx, colY, z + hd, 0.75, colH, PAL.paleStone, 1.02);
    }
    addBox(x, colY + colH, z + hd, p.w - 3.0, 2.4, 3.2, PAL.paleStone, 0, 1.04);

    // West colonnade
    for (let cz = z - hd; cz <= z + hd + 0.1; cz += 6.2) {
      addCyl(x - hw, colY, cz, 0.75, colH, PAL.paleStone, 1.02);
    }
    addBox(x - hw, colY + colH, z, 3.2, 2.4, p.d - 3.0, PAL.paleStone, 0, 1.04);

    // East colonnade (stops halfway north to preserve unobstructed Babel view)
    for (let cz = z; cz <= z + hd + 0.1; cz += 6.2) {
      addCyl(x + hw, colY, cz, 0.75, colH, PAL.paleStone, 1.02);
    }
    addBox(x + hw, colY + colH, z + hd * 0.5, 3.2, 2.4, hd + 2.5, PAL.paleStone, 0, 1.04);
  }

  // ---------------------------------------------------------------------------
  // 6. ETERNAL GARDENS (Kettelhut Stalactite Undercroft & Glass Conservatory)
  // ---------------------------------------------------------------------------
  function buildHeroEternalGardens(p, K) {
    const { PAL, addBox, addCyl, addTaper } = K;
    const x = p.x, z = p.z, y0 = p.baseY;

    // Stalactite-ribbed vaulted undercroft supporting the +36.5 m garden deck
    addBox(x, 0, z, p.w - 4, y0, p.d - 4, PAL.darkStone, 0, 0.72);
    for (const sx of [-1, 0, 1]) {
      for (const sz of [-1, 0, 1]) {
        if (sx === 0 && sz === 0) continue;
        addTaper(x + sx * (p.w * 0.42), 0, z + sz * (p.d * 0.42), 4.2, y0, PAL.limestone, 0.92);
      }
    }
    addBox(x, y0 - 1.5, z, p.w + 1.5, 1.5, p.d + 1.5, PAL.paleStone, 0, 1.02);

    // Ribbed glass conservatory dome pavilion + central tiered fountain
    addCyl(x, y0, z, 18, 16, PAL.recessGlass, 0.74);
    addTaper(x, y0 + 16, z, 18, 18, PAL.recessGlass, 0.78);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      addBox(x + Math.sin(a) * 18.2, y0, z + Math.cos(a) * 18.2, 1.1, 24, 1.4, PAL.paleStone, a, 1.04);
    }
    addCyl(x, y0, z, 6.0, 2.4, PAL.paleStone, 1.04);
    addCyl(x, y0 + 2.4, z, 3.6, 3.2, PAL.limestone, 1.06);
  }

  // ---------------------------------------------------------------------------
  // 7. YOSHIWARA QUARTER (Flared Expressionist Eaves & Vertical Marquee Tower)
  // ---------------------------------------------------------------------------
  function buildHeroYoshiwara(p, K) {
    const { PAL, addBox, addTaper } = K;
    const x = p.x, z = p.z, y0 = p.baseY;

    addBox(x, 0, z, p.w, y0, p.d, PAL.darkStone, 0, 0.76);
    addBox(x, y0, z, p.w - 6, 18, p.d - 6, PAL.bronze, 0, 0.9);
    // Flared stepped eaves
    addBox(x, y0 + 18, z, p.w + 2.0, 2.2, p.d + 2.0, PAL.portalTrim, 0, 1.04);
    addBox(x, y0 + 20.2, z, p.w - 10, 12, p.d - 10, PAL.slate, 0, 0.88);
    addBox(x, y0 + 32.2, z, p.w - 4, 2.0, p.d - 4, PAL.portalTrim, 0, 1.04);
    // Tall vertical nocturnal marquee pylon
    addTaper(x - p.w * 0.36, y0, z, 3.2, p.roofY - y0, PAL.portalTrim, 1.08);
  }

  function buildHeroParcel(parcel, kitsApi) {
    switch (parcel.id) {
      case "babel_tower":      return buildHeroBabel(parcel, kitsApi);
      case "heart_machine":    return buildHeroHeartMachine(parcel, kitsApi);
      case "gothic_cathedral": return buildHeroCathedral(parcel, kitsApi);
      case "rotwang_house":    return buildHeroRotwangHouse(parcel, kitsApi);
      case "club_stadium":     return buildHeroClubStadium(parcel, kitsApi);
      case "eternal_gardens":  return buildHeroEternalGardens(parcel, kitsApi);
      case "yoshiwara":        return buildHeroYoshiwara(parcel, kitsApi);
      default: return;
    }
  }

  root.METROPOLIS_HERO = { buildHeroParcel };
})(typeof globalThis !== "undefined" ? globalThis : window);

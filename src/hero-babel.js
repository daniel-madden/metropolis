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
    const BC = (root.METROPOLIS_CONTRACT && root.METROPOLIS_CONTRACT.babelClearance) || {
      BABEL_BASE_R: 165,
      BABEL_BUTTRESS_R: 215,
      BABEL_PLAZA_R: 220,
      INNER_SKYLINE_R: 235,
      BABEL_APEX_Y: 525,
    };
    const x = p.x;
    const z = p.z;
    const starY = p.starDeckY;      // +340 m walkable star airfield deck
    const starR = Math.max(p.starRadius, 128);
    const apexY = BC.BABEL_APEX_Y;  // Squat, heavy ~2.5:1 citadel apex (+525 m)

    // Strict 5-fold pentagonal symmetry (72 deg) locked to the +340 m Star Airfield Deck
    const STAR_ANGLES = [0, 1, 2, 3, 4].map((k) => -Math.PI * 0.5 + (k * TAU) / 5);
    const FLUTE_ANGLES = [0, 1, 2, 3, 4].map((k) => -Math.PI * 0.5 + ((k + 0.5) * TAU) / 5);

    // 1a. Massive 5-Step Stepped Masonry Plinth Collar (y = 0 m -> +78 m, r = BABEL_BUTTRESS_R -> 146 m)
    // Merges seamlessly into the S3 continuous plaza collar (zero moat / zero gap)
    const plinthSteps = [
      [0.0,  12.0, BC.BABEL_BUTTRESS_R, PAL.darkStone, 0.80],
      [12.0, 26.0, BC.BABEL_BASE_R + 24, PAL.concrete,  0.86],
      [26.0, 42.0, BC.BABEL_BASE_R + 8,  PAL.concrete,  0.90],
      [42.0, 60.0, BC.BABEL_BASE_R - 8,  PAL.limestone, 0.94],
      [60.0, 78.0, BC.BABEL_BASE_R - 19, PAL.limestone, 0.98],
    ];
    for (const [lo, hi, r, col, cav] of plinthSteps) {
      addTaper(x, lo, z, r, hi - lo, col, cav);
      addCyl(x, hi - 1.8, z, r * 0.96 + 2.2, 2.0, PAL.paleStone, 1.04);
    }

    // 1b. Chunky, Broad-Shouldered Ziggurat Shaft Tiers (+78 m -> +472 m)
    // Broad muscular trunk (~35% wider footing & shoulders) + Fredersen panoptic bunker (376 -> 446 m)
    const tiers = [
      [78,  144, 144],
      [144, 212, 132],
      [212, 278, 120],
      [278, starY, 108],
      [starY, 378, 100],
      [378, 446, 94],  // Joh Fredersen's Broad Executive Panoptic Bunker (378 -> 446 m)
      [446, 474, 82],  // Stepped heavy citadel crown base
    ];

    for (const [lo, hi, r] of tiers) {
      const hh = hi - lo;
      const topR = r * 0.92;
      const isPanoptic = lo >= 375 && hi <= 450;

      addTaper(x, lo, z, r, hh, isPanoptic ? PAL.recessGlass : PAL.concrete, isPanoptic ? 0.56 : 0.92);
      // Heavy horizontal limestone cornice bands at bottom & top of each tier
      addCyl(x, lo, z, r + 2.8, 3.0, PAL.paleStone, 1.04);
      addCyl(x, hi - 2.6, z, topR + 3.2, 2.8, PAL.limestone, 1.06);

      if (isPanoptic) {
        // 1b-panoptic: Joh Fredersen's immense broad panoptic window bunker (378 m -> 446 m)
        for (let fy = lo + 6.5; fy < hi - 3.0; fy += 6.5) {
          const t = (fy - lo) / hh;
          const rAt = mix(r, topR, t) + 1.4;
          addCyl(x, fy, z, rAt, 1.25, PAL.paleStone, 1.04);
        }
        const panMuls = 50; // 5 x 10 strict pentagonal rhythm
        for (let m = 0; m < panMuls; m++) {
          const a = -Math.PI * 0.5 + (m / panMuls) * TAU;
          const dx = Math.cos(a);
          const dz = Math.sin(a);
          const yaw = Math.atan2(dx, dz);
          const midR = (r + topR) * 0.5 + 0.65;
          addBox(x + dx * (midR - 0.35), lo + 2.8, z + dz * (midR - 0.35), (midR * TAU) / panMuls * 0.78, hh - 5.6, 0.95, PAL.recessGlass, yaw, 0.52);
          addBeam(
            [x + dx * (r + 1.3), lo + 2.0, z + dz * (r + 1.3)],
            [x + dx * (topR + 1.3), hi - 2.0, z + dz * (topR + 1.3)],
            1.45,
            2.1,
            PAL.paleStone,
            1.06
          );
        }
      } else {
        // 30 deeply fluted vertical ribs (5 x 6) + recessed dark window banks locked to 72° phase
        const ribCount = 30;
        for (let k = 0; k < ribCount; k++) {
          const a = -Math.PI * 0.5 + (k / ribCount) * TAU;
          const dx = Math.cos(a);
          const dz = Math.sin(a);
          const yaw = Math.atan2(dx, dz);
          const midR = (r + topR) * 0.5 + 0.4;
          addBox(x + dx * midR, lo + 3.0, z + dz * midR, (midR * TAU) / ribCount * 0.62, hh - 6.0, 1.0, PAL.recessGlass, yaw, 0.56);
          if (k % 2 === 0) {
            addBeam(
              [x + dx * (r + 1.6), lo + 1.5, z + dz * (r + 1.6)],
              [x + dx * (topR + 1.6), hi - 1.5, z + dz * (topR + 1.6)],
              2.8,
              3.4,
              PAL.paleStone,
              1.02
            );
          }
        }
      }

      // 5 Broad, Chunky Monumental Pentagonal Buttress Pylons locked to 72° STAR_ANGLES
      // Plus 10 thick flanking diagonal shoulder buttresses (+/- 14°)
      for (let k = 0; k < 5; k++) {
        const a = STAR_ANGLES[k];
        const dx = Math.cos(a);
        const dz = Math.sin(a);
        const yaw = Math.atan2(dx, dz);
        const proj = lo < starY ? 22.0 : (isPanoptic ? 13.0 : 10.5);
        const wPylon = lo < starY ? 22.0 : 14.5;
        const midR = (r + topR) * 0.5 + proj * 0.36;
        addBox(x + dx * midR, lo, z + dz * midR, wPylon, hh, proj * 1.25, PAL.limestone, yaw, 1.0);

        for (const sgn of [-1, 1]) {
          const fa = a + sgn * 0.244;
          const fdx = Math.cos(fa);
          const fdz = Math.sin(fa);
          const fyaw = Math.atan2(fdx, fdz);
          const fProj = lo < starY ? 13.0 : 7.5;
          const fMidR = (r + topR) * 0.5 + fProj * 0.32;
          addBox(x + fdx * fMidR, lo, z + fdz * fMidR, lo < starY ? 10.0 : 6.5, hh, fProj * 1.15, PAL.paleStone, fyaw, 0.96);
        }
      }
    }

    // 1b-elevators: Kettelhut's 5 Exposed Exterior Elevator Batteries tracking the widened pentagonal flutes
    const elevLoY = 44.0;
    const elevHiY = starY - 8.0;
    const elevLoR = 154.0;
    const elevHiR = 104.0;
    for (let k = 0; k < 5; k++) {
      const a = FLUTE_ANGLES[k];
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const tx = -dz;
      const tz = dx;
      const yaw = Math.atan2(dx, dz);

      for (const railOff of [-5.2, -0.6, 0.6, 5.2]) {
        const isOuter = Math.abs(railOff) > 2.0;
        addBeam(
          [x + dx * (elevLoR + 2.4) + tx * railOff, elevLoY, z + dz * (elevLoR + 2.4) + tz * railOff],
          [x + dx * (elevHiR + 2.4) + tx * railOff, elevHiY, z + dz * (elevHiR + 2.4) + tz * railOff],
          isOuter ? 1.85 : 0.9,
          isOuter ? 3.0 : 1.6,
          isOuter ? PAL.paleStone : PAL.steel,
          isOuter ? 1.04 : 0.88
        );
      }

      const tieSteps = 17;
      for (let j = 0; j <= tieSteps; j++) {
        const t = j / tieSteps;
        const ty = mix(elevLoY, elevHiY, t);
        const tr = mix(elevLoR, elevHiR, t) + 2.0;
        const isLanding = j % 4 === 0;
        addBox(
          x + dx * tr,
          ty,
          z + dz * tr,
          isLanding ? 14.0 : 11.4,
          isLanding ? 2.8 : 0.95,
          isLanding ? 5.6 : 3.0,
          isLanding ? PAL.limestone : PAL.steel,
          yaw,
          isLanding ? 1.02 : 0.86
        );
      }
    }

    // 1c. Walkable Five-Pointed Star Airfield Deck at +340 m (r = 128 m) + heavy 12-step underside corbels
    const deckThick = 6.5;
    addStar(x, starY - deckThick, z, starR, deckThick, PAL.paleStone, 1.06);
    addStar(x, starY - deckThick - 2.0, z, starR - 2.0, 2.0, PAL.darkStone, 0.72);
    addCyl(x, starY, z, starR * 0.56, 1.1, PAL.limestone, 1.0);

    for (let k = 0; k < 5; k++) {
      const a = STAR_ANGLES[k];
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const yaw = Math.atan2(dx, dz);
      const corbelSteps = 12;
      for (let j = 0; j < corbelSteps; j++) {
        const t = (j + 0.5) / corbelSteps;
        const curve = Math.pow(t, 1.55);
        const rr = mix(84, starR - 2.0, curve);
        const yy = mix(starY - 76, starY - deckThick - 1.5, t);
        const stepH = 74 / corbelSteps + 1.0;
        const radialLen = Math.max(12, rr - 72);
        addBox(x + dx * (72 + radialLen * 0.5), yy, z + dz * (72 + radialLen * 0.5), mix(24, 6.5, t), stepH, radialLen, PAL.limestone, yaw, 0.96);
      }
      addBox(x + dx * (starR * 0.65), starY + 0.05, z + dz * (starR * 0.65), 2.6, 0.18, starR * 0.46, PAL.darkStone, yaw, 0.85);
    }

    // 1d. Compressed, Squat Massive Citadel Crown (+472 m -> +538 m)
    // Heavy upper 5-pointed star apron (+472 m) with 10-step underside corbels
    for (let k = 0; k < 5; k++) {
      const a = STAR_ANGLES[k];
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const yaw = Math.atan2(dx, dz);
      for (let j = 0; j < 10; j++) {
        const t = (j + 0.5) / 10;
        const curve = Math.pow(t, 1.65);
        const rr = mix(68, 114, curve);
        const yy = mix(430, 470, t);
        const radialLen = Math.max(10, rr - 60);
        addBox(x + dx * (60 + radialLen * 0.5), yy, z + dz * (60 + radialLen * 0.5), mix(20, 5.5, t), 5.2, radialLen, PAL.paleStone, yaw, 0.98);
      }
    }
    addStar(x, 470.0, z, 115, 6.0, PAL.paleStone, 1.06);
    addStar(x, 468.0, z, 112, 2.0, PAL.darkStone, 0.74);

    // Three wide, squat stepped citadel lantern drums (476 -> 496 -> 512 -> 524 m)
    const crownDrums = [
      [476, 496, 74],
      [496, 512, 58],
      [512, 524, 42],
    ];
    for (const [lo, hi, r] of crownDrums) {
      const hh = hi - lo;
      addCyl(x, lo, z, r, hh, PAL.recessGlass, 0.60);
      addCyl(x, hi - 1.4, z, r + 2.8, 1.6, PAL.paleStone, 1.06);
      for (let fy = lo + 4.4; fy < hi - 2.0; fy += 4.4) {
        addCyl(x, fy, z, r + 1.0, 0.95, PAL.limestone, 0.96);
      }
      // 50 vertical Expressionist crown fins (5 x 10 strict 72° pentagonal symmetry)
      const finCount = 50;
      for (let j = 0; j < finCount; j++) {
        const a = -Math.PI * 0.5 + (j / finCount) * TAU;
        const dx = Math.cos(a);
        const dz = Math.sin(a);
        const yaw = Math.atan2(dx, dz);
        const isSpine = j % 10 === 0;
        addBox(x + dx * r, lo, z + dz * r, isSpine ? 2.4 : 1.15, hh, isSpine ? 4.2 : 2.6, PAL.paleStone, yaw, isSpine ? 1.08 : 1.02);
      }
    }

    // 25 radial skylight seams (5 x 5) + 10 heavy converging pentagonal cupola ribs to squat apex (+538 m)
    for (let k = 0; k < 25; k++) {
      const a = -Math.PI * 0.5 + (k / 25) * TAU;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const yaw = Math.atan2(dx, dz);
      addBox(x + dx * 26, 524.2, z + dz * 26, 0.65, 0.5, 30, PAL.darkStone, yaw, 0.85);
    }
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI * 0.5 + (k / 10) * TAU;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      addBeam(
        [x + dx * 34, 524, z + dz * 34],
        [x + dx * 18, apexY, z + dz * 18],
        k % 2 === 0 ? 2.4 : 1.6,
        k % 2 === 0 ? 2.4 : 1.6,
        PAL.paleStone,
        1.08
      );
    }
    addCyl(x, apexY - 2.4, z, 20.0, 2.4, PAL.paleStone, 1.1);

    // 1e. Grand Southern Canyon Entrance Pavilion on the S3 Plaza Collar
    const entZ = z + 196;
    addBox(x - 8.0, 0, entZ, 5.5, 22, 10.0, PAL.limestone, 0, 0.98);
    addBox(x + 8.0, 0, entZ, 5.5, 22, 10.0, PAL.limestone, 0, 0.98);
    addBox(x, 21.0, entZ, 24.0, 3.2, 11.2, PAL.paleStone, 0, 1.04);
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

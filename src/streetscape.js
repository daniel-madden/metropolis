/**
 * METROPOLIS (1927) — v4.0 S3 GROUND-LEVEL CIVIL INFRASTRUCTURE & URBAN FURNITURE
 *
 * Pure zero-GC geometry emitter feeding into METROPOLIS_KITS pre-allocated WebGL 2
 * instance pools (0 extra draw calls) + hard physical collider registry for
 * METROPOLIS_GREYBOX (solid poles, bollards, mailboxes, bins, hydrants, and
 * car-only curb boundaries).
 *
 * Reads all parcel & corridor anchors from METROPOLIS_CONTRACT.
 */
(function (root) {
  "use strict";

  const C = root.METROPOLIS_CONTRACT;
  if (!C) throw new Error("METROPOLIS_CONTRACT is required before streetscape.js");

  const PAL_S3 = Object.freeze({
    sidewalk: [0.58, 0.56, 0.52],
    curbStone: [0.70, 0.67, 0.62],
    gutter: [0.16, 0.17, 0.19],
    castIron: [0.14, 0.15, 0.17],
    grateBar: [0.24, 0.25, 0.28],
    crosswalk: [0.80, 0.77, 0.70],
    laneLine: [0.74, 0.68, 0.52],
    lampGlobe: [1.0, 0.875, 0.659], // #ffdfa8 warm incandescent
    signalRed: [0.96, 0.22, 0.16],
    signalAmber: [0.98, 0.72, 0.18],
    signalGreen: [0.22, 0.86, 0.44],
    stopRed: [0.74, 0.16, 0.14],
    mailboxBlue: [0.18, 0.30, 0.46],
    hydrantRed: [0.68, 0.18, 0.14],
    bronzeTrim: [0.54, 0.46, 0.34],
    storeGlass: [0.98, 0.84, 0.58],
    canopyIron: [0.22, 0.24, 0.27],
  });

  const CURB_H = 0.18;
  const colliders = [];
  const walkFloors = [];

  function regCircleCollider(x, z, r, y0, y1, id, carOnly = false) {
    colliders.push({ shape: "circle", x, z, r, y0, y1, id, carOnly });
  }

  function regBoxCollider(x, z, w, d, y0, y1, id, carOnly = false) {
    colliders.push({ shape: "rect", x, z, w, d, y0, y1, id, carOnly });
  }

  function regWalkFloor(x, z, w, d, topY) {
    walkFloors.push({ shape: "rect", x, z, w, d, topY });
  }

  // ---------------------------------------------------------------------------
  // URBAN FURNITURE PREFABS (Human-Scale, Instanced + Collided)
  // ---------------------------------------------------------------------------
  function placeArtDecoLamp(K, x, z, armDirX, armDirZ, id) {
    const { addBox, addCyl, addTaper } = K;
    // Heavy octagonal/cylindrical fluted cast-iron base + tapered column (5.6 m tall)
    addCyl(x, CURB_H, z, 0.26, 0.75, PAL_S3.castIron, 0.90);
    addTaper(x, CURB_H + 0.75, z, 0.16, 4.45, PAL_S3.castIron, 0.92);
    addCyl(x, CURB_H + 5.15, z, 0.22, 0.22, PAL_S3.bronzeTrim, 1.02);
    // Cantilevered Art Deco scroll bracket arm
    const ax = x + armDirX * 0.75;
    const az = z + armDirZ * 0.75;
    addBox(x + armDirX * 0.42, CURB_H + 5.05, z + armDirZ * 0.42, Math.abs(armDirX) > 0.5 ? 0.95 : 0.14, 0.14, Math.abs(armDirZ) > 0.5 ? 0.95 : 0.14, PAL_S3.castIron, 0, 0.95);
    // Bronze lantern cap + warm incandescent globe (cavity 3.85 = lights up at Dusk/Night!)
    addTaper(ax, CURB_H + 5.12, az, 0.34, 0.24, PAL_S3.bronzeTrim, 1.0);
    addCyl(ax, CURB_H + 4.58, az, 0.22, 0.54, PAL_S3.lampGlobe, 3.85);
    addCyl(ax, CURB_H + 4.48, az, 0.14, 0.10, PAL_S3.castIron, 0.92);
    regCircleCollider(x, z, 0.28, 0, 5.6, id, false);
  }

  function placeTrafficSignalTower(K, x, z, faceYaw, id) {
    const { addBox, addCyl } = K;
    // 1920s Metropolis/Berlin-style steel intersection traffic tower (4.8 m tall)
    addBox(x, CURB_H, z, 0.68, 0.75, 0.68, PAL_S3.castIron, faceYaw, 0.88);
    addCyl(x, CURB_H + 0.75, z, 0.14, 3.45, PAL_S3.castIron, 0.92);
    // Signal housing head with bronze Art Deco crown
    addBox(x, CURB_H + 3.45, z, 0.52, 1.38, 0.52, PAL_S3.castIron, faceYaw, 0.95);
    addBox(x, CURB_H + 4.83, z, 0.66, 0.18, 0.66, PAL_S3.bronzeTrim, faceYaw, 1.04);
    // Glowing red / amber / green indicator lenses on all 4 faces (always-on emissive cavity 2.15)
    addBox(x, CURB_H + 4.42, z, 0.56, 0.22, 0.56, PAL_S3.signalRed, faceYaw, 2.15);
    addBox(x, CURB_H + 4.04, z, 0.56, 0.22, 0.56, PAL_S3.signalAmber, faceYaw, 2.05);
    addBox(x, CURB_H + 3.66, z, 0.56, 0.22, 0.56, PAL_S3.signalGreen, faceYaw, 2.15);
    regBoxCollider(x, z, 0.72, 0.72, 0, 5.0, id, false);
  }

  function placeStopSign(K, x, z, yaw, id) {
    const { addBox, addCyl } = K;
    addCyl(x, CURB_H, z, 0.06, 2.35, PAL_S3.castIron, 0.92);
    // Octagonal-profile stop plate (crossed square + 45-deg diamond backing)
    addBox(x, CURB_H + 2.05, z, 0.62, 0.62, 0.07, PAL_S3.stopRed, yaw, 1.02);
    addBox(x, CURB_H + 2.28, z, 0.44, 0.12, 0.09, PAL_S3.crosswalk, yaw, 1.06);
    regCircleCollider(x, z, 0.18, 0, 2.7, id, false);
  }

  function placeTrashBin(K, x, z, id) {
    const { addCyl } = K;
    addCyl(x, CURB_H, z, 0.28, 0.92, PAL_S3.castIron, 0.86);
    addCyl(x, CURB_H + 0.92, z, 0.31, 0.12, PAL_S3.bronzeTrim, 0.98);
    regCircleCollider(x, z, 0.32, 0, 1.15, id, false);
  }

  function placeMailbox(K, x, z, yaw, id) {
    const { addBox } = K;
    // Period 1920s cast-iron pedestal postbox
    addBox(x, CURB_H, z, 0.36, 0.58, 0.36, PAL_S3.castIron, yaw, 0.88);
    addBox(x, CURB_H + 0.58, z, 0.52, 0.72, 0.42, PAL_S3.mailboxBlue, yaw, 0.98);
    addBox(x, CURB_H + 1.30, z, 0.58, 0.14, 0.48, PAL_S3.bronzeTrim, yaw, 1.04);
    regBoxCollider(x, z, 0.54, 0.46, 0, 1.5, id, false);
  }

  function placeFireHydrant(K, x, z, id) {
    const { addCyl, addBox } = K;
    addCyl(x, CURB_H, z, 0.20, 0.72, PAL_S3.hydrantRed, 0.96);
    addCyl(x, CURB_H + 0.72, z, 0.14, 0.14, PAL_S3.bronzeTrim, 1.04);
    addBox(x, CURB_H + 0.44, z, 0.48, 0.14, 0.14, PAL_S3.hydrantRed, 0, 0.96);
    regCircleCollider(x, z, 0.24, 0, 0.95, id, false);
  }

  function placeBollard(K, x, z, id) {
    const { addCyl } = K;
    addCyl(x, CURB_H, z, 0.16, 0.88, PAL_S3.castIron, 0.88);
    addCyl(x, CURB_H + 0.88, z, 0.19, 0.10, PAL_S3.bronzeTrim, 1.04);
    regCircleCollider(x, z, 0.20, 0, 1.05, id, false);
  }

  function placeStormGrate(K, x, z, alongZ = true) {
    const { addBox } = K;
    // Recessed gutter frame + iron grate slats
    const gw = alongZ ? 0.62 : 1.15;
    const gd = alongZ ? 1.15 : 0.62;
    addBox(x, 0.005, z, gw, 0.03, gd, PAL_S3.gutter, 0, 0.55);
    for (let k = -2; k <= 2; k++) {
      if (alongZ) {
        addBox(x, 0.032, z + k * 0.20, gw - 0.10, 0.02, 0.07, PAL_S3.grateBar, 0, 0.85);
      } else {
        addBox(x + k * 0.20, 0.032, z, 0.07, 0.02, gd - 0.10, PAL_S3.grateBar, 0, 0.85);
      }
    }
  }

  function placeManhole(K, x, z) {
    const { addCyl } = K;
    addCyl(x, 0.01, z, 0.48, 0.03, PAL_S3.castIron, 0.78);
    addCyl(x, 0.035, z, 0.38, 0.015, PAL_S3.grateBar, 0.88);
  }

  function placeCrosswalk(K, cx, cz, spanW, alongX = true) {
    const { addBox } = K;
    const count = Math.max(4, Math.floor(spanW / 1.15));
    for (let i = 0; i < count; i++) {
      const off = -spanW * 0.5 + 0.6 + (i + 0.5) * ((spanW - 1.2) / count);
      if (alongX) {
        addBox(cx + off, 0.015, cz, 0.52, 0.025, 3.2, PAL_S3.crosswalk, 0, 0.96);
      } else {
        addBox(cx, 0.015, cz + off, 3.2, 0.025, 0.52, PAL_S3.crosswalk, 0, 0.96);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // RAISED SIDEWALK SEGMENT WITH CHAMFERED CORNERS, GUTTER & CAR CURB BOUNDARY
  // ---------------------------------------------------------------------------
  function addSidewalkBlock(K, x, z, w, d, id, gutterSide = "none") {
    const { addBox } = K;
    // Main raised stone slab (+0.18 m) + bevelled curbstone lip
    addBox(x, 0, z, w, CURB_H, d, PAL_S3.sidewalk, 0, 0.88);
    addBox(x, 0, z, w + 0.16, CURB_H - 0.02, d + 0.16, PAL_S3.curbStone, 0, 0.94);
    // Chamfered 45-degree corner kerbstones
    const ch = 0.55;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addBox(x + sx * (w * 0.5 - ch * 0.45), 0, z + sz * (d * 0.5 - ch * 0.45), ch, CURB_H + 0.01, ch, PAL_S3.curbStone, Math.PI * 0.25, 0.96);
      }
    }
    // Recessed dark drainage gutter strip along roadway curb edge
    if (gutterSide === "east") {
      addBox(x + w * 0.5 + 0.32, 0.004, z, 0.58, 0.02, d, PAL_S3.gutter, 0, 0.62);
    } else if (gutterSide === "west") {
      addBox(x - w * 0.5 - 0.32, 0.004, z, 0.58, 0.02, d, PAL_S3.gutter, 0, 0.62);
    } else if (gutterSide === "north") {
      addBox(x, 0.004, z - d * 0.5 - 0.32, w, 0.02, 0.58, PAL_S3.gutter, 0, 0.62);
    } else if (gutterSide === "south") {
      addBox(x, 0.004, z + d * 0.5 + 0.32, w, 0.02, 0.58, PAL_S3.gutter, 0, 0.62);
    }
    regWalkFloor(x, z, w, d, CURB_H);
    // Hard physical curb boundary for driveable cars (pedestrians can step up onto +0.18 m curb!)
    regBoxCollider(x, z, w + 0.25, d + 0.25, 0, 1.8, `${id}_curb`, true);
  }

  // ---------------------------------------------------------------------------
  // GROUND-FLOOR STOREFRONT PLINTHS, ARCADE COLUMNS & ENTRANCE CANOPIES
  // ---------------------------------------------------------------------------
  function buildStorefrontFrontages(K) {
    const { addBox, PAL } = K;
    const frontIds = ["west_fin", "west_glass", "west_bank", "east_grid", "east_sign", "east_court"];
    for (const pid of frontIds) {
      const p = C.parcels.find((x) => x.id === pid);
      if (!p) continue;
      const facesEast = p.x < 0;
      const edgeX = facesEast ? p.x + p.w * 0.5 : p.x - p.w * 0.5;
      const dir = facesEast ? 1 : -1;

      // Ground-floor dark bronze storefront fascia + warm night-illuminated display bays (y = 0.6..4.4 m)
      const bayCount = Math.max(3, Math.floor((p.d - 3.0) / 4.2));
      const baySpan = (p.d - 3.0) / bayCount;
      for (let i = 0; i < bayCount; i++) {
        const bz = p.z - (p.d - 3.0) * 0.5 + (i + 0.5) * baySpan;
        // Recessed storefront display window (ignites warmly at Dusk/Night via cavity 3.55)
        addBox(edgeX + dir * 0.26, 0.75, bz, 0.32, 3.3, baySpan * 0.68, PAL_S3.storeGlass, 0, 3.55);
        // Stone arcade pier between shopfronts
        addBox(edgeX + dir * 0.55, 0, bz - baySpan * 0.5, 0.85, 5.2, 0.72, PAL.limestone, 0, 0.94);
      }
      // End arcade pier + cantilevered steel-and-bronze entrance canopy (y = 4.9 m)
      addBox(edgeX + dir * 0.55, 0, p.z + (p.d - 3.0) * 0.5, 0.85, 5.2, 0.72, PAL.limestone, 0, 0.94);
      addBox(edgeX + dir * 1.15, 4.85, p.z, 2.1, 0.42, p.d - 1.2, PAL_S3.canopyIron, 0, 0.92);
      addBox(edgeX + dir * 2.18, 4.78, p.z, 0.16, 0.56, p.d - 1.2, PAL_S3.bronzeTrim, 0, 1.04);
    }
  }

  // ---------------------------------------------------------------------------
  // MAIN BUILD ENTRYPOINT
  // ---------------------------------------------------------------------------
  function buildStreetscape(K) {
    colliders.length = 0;
    walkFloors.length = 0;

    const { addBox } = K;

    // 1. GRAND BOULEVARD RAISED SIDEWALKS (+0.18 m), GUTTERS, GRATES & MANHOLES
    //    Divided cleanly by crosswalk intersections at Z = 165, 124, 92, 60
    const westSegments = [
      { z0: 127, z1: 162, id: "sw_west_south" },
      { z0: 95,  z1: 121, id: "sw_west_mid" },
      { z0: 63,  z1: 89,  id: "sw_west_north" },
    ];
    for (const seg of westSegments) {
      const cz = (seg.z0 + seg.z1) * 0.5;
      const d = seg.z1 - seg.z0;
      // Keep sidewalk flush inside X = [-18.2, -14.2] (clear of west_glass at -16 -> clamp outer edge to -15.9 on mid)
      const outerX = seg.id === "sw_west_mid" ? -15.9 : -18.4;
      const innerX = -14.0;
      const w = innerX - outerX;
      addSidewalkBlock(K, (outerX + innerX) * 0.5, cz, w, d, seg.id, "east");
      // Corner bollards protecting pedestrian crossings
      placeBollard(K, innerX - 0.35, seg.z1 - 0.5, `${seg.id}_bol_n`);
      placeBollard(K, innerX - 0.35, seg.z0 + 0.5, `${seg.id}_bol_s`);
    }

    const eastSegments = [
      { z0: 127, z1: 162, id: "sw_east_south" },
      { z0: 95,  z1: 121, id: "sw_east_mid" },
      { z0: 63,  z1: 89,  id: "sw_east_north" },
    ];
    for (const seg of eastSegments) {
      const cz = (seg.z0 + seg.z1) * 0.5;
      const d = seg.z1 - seg.z0;
      const innerX = 14.0;
      const outerX = 18.2;
      const w = outerX - innerX;
      addSidewalkBlock(K, (innerX + outerX) * 0.5, cz, w, d, seg.id, "west");
      placeBollard(K, innerX + 0.35, seg.z1 - 0.5, `${seg.id}_bol_n`);
      placeBollard(K, innerX + 0.35, seg.z0 + 0.5, `${seg.id}_bol_s`);
    }

    // South Grand Boulevard & Domplatz approach sidewalks (Z = 183..186.5)
    addSidewalkBlock(K, -35, 185.0, 42, 3.4, "sw_south_west", "north");
    addSidewalkBlock(K, 35, 185.0, 42, 3.4, "sw_south_east", "north");
    // Domplatz cathedral western parvis sidewalk (X = 72..82, Z = 128..168)
    addSidewalkBlock(K, 76.5, 148.0, 9.0, 38.0, "sw_domplatz", "west");
    for (let bz = 132; bz <= 164; bz += 8) {
      placeBollard(K, 72.4, bz, `domplatz_bol_${bz}`);
    }

    // 2. ROADWAY LANE DIVIDERS, MANHOLES, STORM GRATES & CROSSWALKS (Grand Boulevard)
    for (let z = 62; z <= 162; z += 8) {
      // Dashed period lane dividers along West (-9.5) and East (+9.5) motorways
      addBox(-9.5, 0.015, z, 0.16, 0.02, 3.4, PAL_S3.laneLine, 0, 0.94);
      addBox(9.5, 0.015, z, 0.16, 0.02, 3.4, PAL_S3.laneLine, 0, 0.94);
    }
    for (let z = 68; z <= 160; z += 18) {
      placeManhole(K, -9.5, z);
      placeManhole(K, 9.5, z);
      placeStormGrate(K, -13.65, z - 4, true);
      placeStormGrate(K, 13.65, z - 4, true);
    }
    // Crosswalks at major boulevard intersections
    for (const cz of [165.0, 124.0, 92.0]) {
      placeCrosswalk(K, -9.5, cz, 8.2, true);
      placeCrosswalk(K, 9.5, cz, 8.2, true);
    }
    // South Boulevard crosswalks & manholes
    placeCrosswalk(K, -17.5, 175.0, 11.0, false);
    placeCrosswalk(K, 17.5, 175.0, 11.0, false);
    placeCrosswalk(K, 62.0, 166.5, 10.0, true);
    for (let x = -48; x <= 56; x += 20) {
      if (Math.abs(x) < 6) continue;
      placeManhole(K, x, 175.0);
      placeStormGrate(K, x + 5, 182.9, false);
    }

    // 3. ART DECO STREETLIGHTS (Every 18-22 m along curbs — ignite warmly at Dusk/Night)
    let lampIdx = 0;
    for (const z of [158, 138, 116, 98, 84, 66]) {
      placeArtDecoLamp(K, -14.45, z, 1, 0, `lamp_w_${lampIdx++}`);
      placeArtDecoLamp(K, 14.45, z, -1, 0, `lamp_e_${lampIdx++}`);
    }
    for (const x of [-48, -26, 26, 48]) {
      placeArtDecoLamp(K, x, 183.7, 0, -1, `lamp_s_${lampIdx++}`);
    }
    for (const z of [134, 148, 162]) {
      placeArtDecoLamp(K, 72.6, z, -1, 0, `lamp_dom_${lampIdx++}`);
    }

    // Inner Ring 2 radial avenue streetlights (r = 250 m & r = 340 m) for visual continuity
    const babel = C.parcels.find((p) => p.id === "babel_tower");
    if (babel) {
      for (let s = 0; s < 12; s++) {
        const a = (s / 12) * Math.PI * 2;
        for (const r of [255, 340]) {
          const lx = babel.x + Math.cos(a) * r + Math.sin(a) * 11;
          const lz = babel.z + Math.sin(a) * r - Math.cos(a) * 11;
          // Skip Ring 1 canyon overlap
          if (Math.abs(lx) < 125 && lz > -120 && lz < 210) continue;
          placeArtDecoLamp(K, lx, lz, -Math.sin(a), Math.cos(a), `lamp_r2_${lampIdx++}`);
        }
      }
    }

    // 4. 1920s TRAFFIC SIGNAL TOWERS & CORNER STOP SIGNS
    placeTrafficSignalTower(K, -14.55, 161.2, 0, "signal_gb_sw");
    placeTrafficSignalTower(K, 14.55, 161.2, 0, "signal_gb_se");
    placeTrafficSignalTower(K, -14.55, 127.8, 0, "signal_gb_mw");
    placeTrafficSignalTower(K, 14.55, 127.8, 0, "signal_gb_me");
    placeTrafficSignalTower(K, 72.6, 166.2, Math.PI * 0.5, "signal_domplatz");

    placeStopSign(K, -14.6, 159.0, 0, "stop_gb_sw");
    placeStopSign(K, 14.6, 159.0, Math.PI, "stop_gb_se");
    placeStopSign(K, -14.6, 120.2, 0, "stop_gb_mw");
    placeStopSign(K, 14.6, 120.2, Math.PI, "stop_gb_me");
    placeStopSign(K, 72.8, 163.5, Math.PI * 0.5, "stop_domplatz");

    // 5. STREET PROPS: TRASH BINS, MAILBOXES & FIRE HYDRANTS
    placeMailbox(K, -15.2, 156.2, Math.PI * 0.5, "mailbox_w1");
    placeMailbox(K, 15.2, 156.2, -Math.PI * 0.5, "mailbox_e1");
    placeMailbox(K, -15.0, 114.0, Math.PI * 0.5, "mailbox_w2");
    placeMailbox(K, 73.4, 151.0, -Math.PI * 0.5, "mailbox_dom");

    placeTrashBin(K, -14.8, 154.0, "bin_w1");
    placeTrashBin(K, 14.8, 154.0, "bin_e1");
    placeTrashBin(K, -14.8, 134.0, "bin_w2");
    placeTrashBin(K, 14.8, 134.0, "bin_e2");
    placeTrashBin(K, 14.8, 102.0, "bin_e3");
    placeTrashBin(K, 73.2, 143.0, "bin_dom");

    placeFireHydrant(K, -14.4, 149.5, "hydrant_w1");
    placeFireHydrant(K, 14.4, 149.5, "hydrant_e1");
    placeFireHydrant(K, -14.4, 108.5, "hydrant_w2");
    placeFireHydrant(K, 14.4, 108.5, "hydrant_e2");
    placeFireHydrant(K, 72.5, 138.0, "hydrant_dom");

    // 6. GROUND-FLOOR STOREFRONT PLINTHS, ARCADE COLUMNS & ENTRANCE CANOPIES
    buildStorefrontFrontages(K);
  }

  root.METROPOLIS_STREETSCAPE = {
    buildStreetscape,
    getColliders: () => ({ wallSolids: colliders, walkFloors }),
  };
})(typeof globalThis !== "undefined" ? globalThis : window);

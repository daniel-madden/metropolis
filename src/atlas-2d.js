/**
 * METROPOLIS (1927) — v4.0 2D MASTER PLAN & SPATIAL ATLAS (Step 2 / Step 8 Overhaul)
 *
 * Pure 2D Canvas architectural site plan reading EXCLUSIVELY from
 * globalThis.METROPOLIS_CONTRACT (src/world-contract.js).
 * ZERO hardcoded world coordinates. ZERO WebGL / 3D code.
 *
 * Step 8 Blueprint & Decluttering Overhaul:
 *   - Zero-Overlap Label Engine (6 px padded bounding boxes, strict priority 1..4)
 *   - Zoom-Tiered Disclosure (< 0.75 px/m shows only 6 Primary Hero Landmarks + Active Cam + Player)
 *   - Crisp Hover Gold Highlight & Floating Blueprint Tooltip
 *   - Dedicated Bottom Status Bar (zero footer overlaps)
 *   - Blueprint Restraint (0.08 GC cone opacity, subtle Ring 2 blocks, 0.22 unfocused strata dimming)
 */
(function () {
  "use strict";

  const C = globalThis.METROPOLIS_CONTRACT;
  if (!C) {
    throw new Error("METROPOLIS_CONTRACT is required before atlas-2d.js");
  }

  const canvas = document.getElementById("atlas-canvas");
  const ctx = canvas.getContext("2d");
  const tooltipEl = document.getElementById("atlas-tooltip");

  const stratumMap = new Map(C.strata.map((s) => [s.id, s]));

  // 6 Primary Hero Landmarks shown at overview zoom (pxPerM < 0.75)
  const PRIMARY_HERO_IDS = new Set([
    "babel_tower",
    "club_stadium",
    "eternal_gardens",
    "gothic_cathedral",
    "yoshiwara",
    "south_obs_exchange",
  ]);

  const b = C.scale.bounds;
  const boundsCenterX = (b.minX + b.maxX) * 0.5;
  const boundsCenterZ = (b.minZ + b.maxZ) * 0.5;
  const boundsSpanX = b.maxX - b.minX;
  const boundsSpanZ = b.maxZ - b.minZ;

  const view = {
    cx: boundsCenterX,
    cz: boundsCenterZ,
    pxPerM: 1.1,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartCx: 0,
    dragStartCz: 0,
    hoverWorld: null,
    hoverScreen: [0, 0],
    hovered: null,
    hoveredStratumToggle: null,
    selected: { kind: "camera", item: C.goldenCameras[0] },
  };

  const visibleStrata = new Set(C.strata.map((s) => s.id));
  const layers = {
    corridors: true,
    skybridges: true,
    lifts: true,
    portals: true,
    cameras: true,
    labels: true,
    grid: true,
  };

  // Per-frame placed label bounding boxes (6 px padding included) — verified 0 overlaps!
  let placedLabels = [];

  const report = C.validate();
  console.groupCollapsed(
    `[METROPOLIS v4.0] World Contract Sanity Check — ${report.ok ? "PASS" : "FAIL"}`
  );
  console.log("Summary:", {
    parcels: report.parcelCount,
    portals: report.portalCount,
    transitLoops: `${report.closedLoopCount}/${report.corridorCount} closed`,
    skybridges: report.skybridgeCount,
    lifts: report.liftCount,
    goldenCameras: report.cameraCount,
    overlaps: report.overlapCount,
    tightClearances: report.tightClearanceCount,
    openLoops: report.openLoopCount,
    maxRoadGradePct: `${report.maxRoadGradePct}% (limit ${C.scale.roadMaxGradePct}%)`,
    maxAdhesionRailGradePct: `${report.maxAdhesionRailGradePct}% (limit ${C.scale.adhesionRailMaxGradePct}%)`,
    bedrockClearanceM: `${report.bedrockClearanceM} m`,
  });
  if (report.errors.length) console.error("Errors:", report.errors);
  if (report.warnings.length) console.warn("Warnings:", report.warnings);
  console.groupEnd();

  let playerPose = null;

  globalThis.METROPOLIS_ATLAS = {
    contract: C,
    report,
    getView: () => ({ cx: view.cx, cz: view.cz, pxPerM: view.pxPerM }),
    setZoom(pxPerM) {
      view.pxPerM = Math.max(0.08, Math.min(8, pxPerM));
      render();
    },
    setView(cx, cz, pxPerM) {
      view.cx = cx;
      view.cz = cz;
      view.pxPerM = Math.max(0.08, Math.min(8, pxPerM));
      render();
    },
    getPlacedLabels: () => placedLabels.map((b) => ({ ...b })),
    fitPlan,
    focusCamera,
    render,
    setPlayerPose(x, y, z, yawRad) {
      playerPose = { x, y, z, yaw: yawRad };
      if (!document.getElementById("atlas-view")?.hidden) render();
    },
  };

  // ---------------------------------------------------------------------------
  // COORDINATE TRANSFORMS & STRATUM FOCUS ALPHA (0.22 Dimming for Unfocused Strata)
  // ---------------------------------------------------------------------------
  function worldToScreen(wx, wz) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    return [
      w * 0.5 + (wx - view.cx) * view.pxPerM,
      h * 0.5 + (wz - view.cz) * view.pxPerM,
    ];
  }

  function screenToWorld(sx, sy) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    return [
      view.cx + (sx - w * 0.5) / view.pxPerM,
      view.cz + (sy - h * 0.5) / view.pxPerM,
    ];
  }

  function stratumOfHit(hit) {
    if (!hit) return null;
    if (hit.kind === "parcel" || hit.kind === "camera") return hit.item.stratum;
    if (hit.kind === "lift") return hit.item.strata[0];
    return null;
  }

  function getStratumAlpha(sid) {
    if (visibleStrata.size <= 1) return 1.0;
    if (view.hoveredStratumToggle) {
      return sid === view.hoveredStratumToggle ? 1.0 : 0.22;
    }
    const focusSid = stratumOfHit(view.hovered) || stratumOfHit(view.selected);
    if (!focusSid) return sid === "S1" || sid === "S2" ? 0.22 : 1.0;
    const focusSub = focusSid === "S1" || focusSid === "S2";
    const thisSub = sid === "S1" || sid === "S2";
    // When focusing subterranean (S1/S2), dim surface strata to 0.22; when focusing surface (S3-S5), dim subterranean to 0.22
    if (focusSub) return sid === focusSid ? 1.0 : 0.22;
    return thisSub ? 0.22 : 1.0;
  }

  function fitPlan() {
    const w = Math.max(canvas.clientWidth, 320);
    const h = Math.max(canvas.clientHeight, 240);
    const pad = 0.86;
    view.cx = boundsCenterX;
    view.cz = boundsCenterZ;
    view.pxPerM = Math.min((w * pad) / boundsSpanX, (h * pad) / boundsSpanZ);
    render();
  }

  function focusCamera(cam) {
    if (!cam) return;
    view.selected = { kind: "camera", item: cam };
    view.cx = (cam.eye[0] + cam.target[0]) * 0.5;
    view.cz = (cam.eye[2] + cam.target[2]) * 0.5;
    const span = Math.max(Math.hypot(cam.target[0] - cam.eye[0], cam.target[2] - cam.eye[2]), 180);
    const minDim = Math.min(canvas.clientWidth || 800, canvas.clientHeight || 600);
    view.pxPerM = Math.max(0.5, Math.min(3.5, (minDim * 0.65) / span));
    renderDossier();
    syncCameraButtons();
    render();
  }

  function updateScaleBar() {
    const targetPx = 110;
    const rawM = targetPx / view.pxPerM;
    const steps = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
    let niceM = steps[steps.length - 1];
    for (const s of steps) {
      if (s >= rawM * 0.75) {
        niceM = s;
        break;
      }
    }
    const barPx = Math.round(niceM * view.pxPerM);
    document.getElementById("scale-bar-label").textContent = `${niceM} m (1:${Math.round(1000 / Math.max(view.pxPerM, 0.01))})`;
    document.getElementById("scale-bar-line").style.width = `${barPx}px`;
  }

  // ---------------------------------------------------------------------------
  // ZERO-OVERLAP LABEL ENGINE (6 px Padding, Priority 1 -> 4)
  // ---------------------------------------------------------------------------
  const LABEL_PAD = 6;

  function tryPlaceLabelBox(left, top, width, height, id, priority) {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    const box = {
      id,
      priority,
      x0: left - LABEL_PAD,
      y0: top - LABEL_PAD,
      x1: left + width + LABEL_PAD,
      y1: top + height + LABEL_PAD,
    };
    if (box.x0 < 6 || box.y0 < 6 || box.x1 > cw - 6 || box.y1 > ch - 6) {
      return false;
    }
    // Also keep top-left scale bar & top-right compass clear
    if (box.x0 < 165 && box.y0 < 56) return false;
    if (box.x1 > cw - 68 && box.y0 < 64) return false;

    for (let i = 0; i < placedLabels.length; i++) {
      const b = placedLabels[i];
      const separated =
        box.x1 <= b.x0 ||
        box.x0 >= b.x1 ||
        box.y1 <= b.y0 ||
        box.y0 >= b.y1;
      if (!separated) return false;
    }
    placedLabels.push(box);
    return true;
  }

  function drawLabelsPass() {
    if (!layers.labels) return;
    const overviewMode = view.pxPerM < 0.75 && visibleStrata.size > 1;
    const candidates = [];

    // Priority 1: Live Player Marker
    if (playerPose) {
      const [sx, sy] = worldToScreen(playerPose.x, playerPose.z);
      candidates.push({
        id: "player",
        priority: 1,
        sx: sx + 9,
        sy: sy + 4,
        align: "left",
        title: `PLAYER (${playerPose.y.toFixed(0)}m)`,
        sub: null,
        color: "#6fd396",
        font: "600 10px monospace",
      });
    }

    // Priority 2: Active Golden Camera (always) + Secondary Golden Cameras (zoomed >= 0.75)
    if (layers.cameras) {
      for (const cam of C.goldenCameras) {
        if (!visibleStrata.has(cam.stratum)) continue;
        const isActive = view.selected?.kind === "camera" && view.selected.item.id === cam.id;
        if (!isActive && overviewMode) continue;
        if (!isActive && getStratumAlpha(cam.stratum) < 0.5) continue;
        const [ex, ey] = worldToScreen(cam.eye[0], cam.eye[2]);
        candidates.push({
          id: `cam:${cam.id}`,
          priority: isActive ? 2 : 4,
          sx: ex + 8,
          sy: ey - 12,
          align: "left",
          title: cam.id,
          sub: null,
          color: isActive ? "#ffffff" : "#e6c675",
          font: "600 10px monospace",
        });
      }
    }

    // Priority 3: 6 Primary Hero Landmarks · Priority 4: Secondary Parcels (only when pxPerM >= 0.75 or 1 stratum)
    for (const p of C.parcels) {
      if (!visibleStrata.has(p.stratum)) continue;
      const isPrimary = PRIMARY_HERO_IDS.has(p.id);
      if (!isPrimary && overviewMode) continue;
      const alpha = getStratumAlpha(p.stratum);
      if (alpha < 0.5 && !isPrimary) continue;

      const st = stratumMap.get(p.stratum);
      const [lx, ly] = worldToScreen(p.x, p.z);
      const isSel = view.selected?.kind === "parcel" && view.selected.item.id === p.id;
      const labelText =
        p.name.length > 24 && view.pxPerM < 1.15
          ? p.name.replace("The ", "").replace(" Quarter", "").replace(" & Domplatz", "")
          : p.name;
      candidates.push({
        id: `parcel:${p.id}`,
        priority: isPrimary ? 3 : 4,
        sx: lx,
        sy: p.id === "babel_tower" ? ly - 10 : ly - 8,
        align: "center",
        title: labelText,
        sub: view.pxPerM >= 0.55 || isPrimary ? `${p.roofY >= 0 ? "+" : ""}${p.roofY}m` : null,
        color: isSel ? "#ffffff" : isPrimary ? "#f2ebd9" : "#d4d0c5",
        subColor: st.color,
        font: isPrimary ? "600 10.5px monospace" : "9.5px monospace",
        alpha,
      });
    }

    candidates.sort((a, b) => a.priority - b.priority);

    for (const c of candidates) {
      ctx.save();
      ctx.font = c.font;
      const titleW = Math.ceil(ctx.measureText(c.title).width);
      let subW = 0;
      if (c.sub) {
        ctx.font = "9px monospace";
        subW = Math.ceil(ctx.measureText(c.sub).width);
      }
      const boxW = Math.max(titleW, subW) + 8;
      const boxH = c.sub ? 24 : 14;
      const left = c.align === "center" ? Math.round(c.sx - boxW * 0.5) : Math.round(c.sx);
      const top = Math.round(c.sy);

      if (!tryPlaceLabelBox(left, top, boxW, boxH, c.id, c.priority)) {
        ctx.restore();
        continue;
      }

      ctx.globalAlpha = c.alpha ?? 1.0;
      // Subtle dark blueprint pill backing so text reads cleanly over lines
      ctx.fillStyle = "rgba(9, 11, 15, 0.78)";
      ctx.fillRect(left, top, boxW, boxH);
      if (c.priority <= 3) {
        ctx.strokeStyle = "rgba(230, 198, 117, 0.24)";
        ctx.lineWidth = 0.75;
        ctx.strokeRect(left, top, boxW, boxH);
      }

      ctx.font = c.font;
      ctx.fillStyle = c.color;
      ctx.textBaseline = "top";
      if (c.align === "center") {
        ctx.textAlign = "center";
        ctx.fillText(c.title, left + boxW * 0.5, top + 2);
        if (c.sub) {
          ctx.font = "9px monospace";
          ctx.fillStyle = c.subColor || c.color;
          ctx.fillText(c.sub, left + boxW * 0.5, top + 13);
        }
      } else {
        ctx.textAlign = "left";
        ctx.fillText(c.title, left + 4, top + 2);
      }
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // GEOMETRY DRAWING PASSES
  // ---------------------------------------------------------------------------
  function drawStar5(cx, cz, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? outerR : innerR;
      const [sx, sy] = worldToScreen(cx + Math.cos(a) * rad, cz + Math.sin(a) * rad);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
  }

  function drawGrid() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const [x0, z0] = screenToWorld(0, 0);
    const [x1, z1] = screenToWorld(w, h);
    const step = view.pxPerM > 2.2 ? 20 : view.pxPerM > 0.9 ? 50 : view.pxPerM > 0.35 ? 100 : 250;

    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.038)";
    ctx.lineWidth = 1;
    const startX = Math.floor(x0 / step) * step;
    const startZ = Math.floor(z0 / step) * step;
    for (let x = startX; x <= x1; x += step) {
      const [sx] = worldToScreen(x, 0);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();
    }
    for (let z = startZ; z <= z1; z += step) {
      const [, sy] = worldToScreen(0, z);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();
    }

    const [ax0] = worldToScreen(0, 0);
    ctx.strokeStyle = "rgba(230, 198, 117, 0.12)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ax0, 0);
    ctx.lineTo(ax0, h);
    ctx.stroke();
    ctx.restore();
  }

  function drawRing2Fabric() {
    const fab = globalThis.METROPOLIS_FABRIC;
    if (!fab) return;
    const [cx, cz] = fab.center;
    const [scx, scz] = worldToScreen(cx, cz);
    const s3Alpha = getStratumAlpha("S3");
    ctx.save();
    ctx.globalAlpha = s3Alpha;

    // Hairline radial spokes & concentric avenues
    ctx.strokeStyle = "rgba(201, 166, 124, 0.11)";
    ctx.lineWidth = 0.85;
    for (const rd of fab.getRing2Roads()) {
      if (rd.kind === "ring") {
        ctx.beginPath();
        ctx.arc(scx, scz, rd.r * view.pxPerM, 0, Math.PI * 2);
        ctx.stroke();
      } else if (rd.kind === "spoke") {
        const [x0, y0] = worldToScreen(cx + Math.cos(rd.angle) * rd.r0, cz + Math.sin(rd.angle) * rd.r0);
        const [x1, y1] = worldToScreen(cx + Math.cos(rd.angle) * rd.r1, cz + Math.sin(rd.angle) * rd.r1);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }

    // Subtle Ring 2 polar-wedge city block footprints beneath Ring 1
    ctx.fillStyle = "rgba(126, 182, 217, 0.055)";
    ctx.strokeStyle = "rgba(126, 182, 217, 0.16)";
    ctx.lineWidth = 0.65;
    for (const blk of fab.getRing2Blocks()) {
      if (blk.rMin != null && blk.rMax != null) {
        const rInPx = blk.rMin * view.pxPerM;
        const rOutPx = blk.rMax * view.pxPerM;
        if (rOutPx - rInPx < 1.2) continue;
        ctx.beginPath();
        ctx.arc(scx, scz, rOutPx, blk.a0, blk.a1, false);
        ctx.arc(scx, scz, rInPx, blk.a1, blk.a0, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const [bx, by] = worldToScreen(blk.x, blk.z);
        const sw = blk.w * view.pxPerM;
        const sd = blk.d * view.pxPerM;
        if (sw < 1.2) continue;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-blk.rotY);
        ctx.fillRect(-sw * 0.5, -sd * 0.5, sw, sd);
        ctx.strokeRect(-sw * 0.5, -sd * 0.5, sw, sd);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawMasterplanDistricts() {
    if (!C.districts) return;
    const babel = C.parcels.find((p) => p.id === "babel_tower");
    const cx = babel ? babel.x : 0;
    const cz = babel ? babel.z : -260;
    const [scx, scz] = worldToScreen(cx, cz);

    ctx.save();
    // 1. Highlight the 3 canonical concentric ring roads (r = 220, 520, 880 m)
    if (C.ringRoads && (visibleStrata.has("S3") || visibleStrata.has("S4"))) {
      ctx.strokeStyle = "rgba(230, 198, 117, 0.32)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 4]);
      for (const rr of C.ringRoads) {
        ctx.beginPath();
        ctx.arc(scx, scz, rr * view.pxPerM, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // 2. Render polar masterplan district wedges (surface & subterranean floorplans)
    for (const d of C.districts) {
      const anyVis = (d.strata || [d.stratum]).some((s) => visibleStrata.has(s));
      if (!anyVis) continue;
      const alpha = getStratumAlpha(d.stratum);
      const rInPx = d.rMin * view.pxPerM;
      const rOutPx = d.rMax * view.pxPerM;
      if (rOutPx < 4) continue;

      // Convert North=0 deg clockwise bearing to Canvas angle (East=0, South=+PI/2, North=-PI/2)
      const a0 = ((d.aStartDeg - 90) * Math.PI) / 180;
      let a1 = ((d.aEndDeg - 90) * Math.PI) / 180;
      if (d.aEndDeg <= d.aStartDeg) a1 += Math.PI * 2;
      const fullCircle = d.aEndDeg - d.aStartDeg >= 360;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = d.fill;
      ctx.strokeStyle = d.color;
      ctx.lineWidth = d.carveRing2 ? 1.5 : 1.1;
      if (!d.carveRing2) ctx.setLineDash([4, 4]);

      ctx.beginPath();
      if (fullCircle) {
        ctx.arc(scx, scz, rOutPx, 0, Math.PI * 2, false);
        if (rInPx > 0.5) ctx.arc(scx, scz, rInPx, Math.PI * 2, 0, true);
      } else {
        ctx.arc(scx, scz, rOutPx, a0, a1, false);
        ctx.arc(scx, scz, rInPx, a1, a0, true);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // District banner label at sector centroid
      const midR = (d.rMin + d.rMax) * 0.52;
      const midA = fullCircle ? -Math.PI * 0.5 : (a0 + a1) * 0.5;
      const lx = scx + Math.cos(midA) * midR * view.pxPerM;
      const ly = scz + Math.sin(midA) * midR * view.pxPerM;
      if (d.id !== "babel_plaza" && rOutPx - rInPx > 28) {
        ctx.font = "600 10px ui-monospace, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = d.color;
        ctx.fillText(d.shortName.toUpperCase(), lx, ly);
      }
      ctx.restore();
    }

    // 3. Emphasize Masterplan Express Lift Shafts (LIFT A–D)
    for (const l of C.liftShafts) {
      if (!l.label) continue;
      if (!l.strata.some((s) => visibleStrata.has(s))) continue;
      const [sx, sy] = worldToScreen(l.x, l.z);
      ctx.save();
      ctx.fillStyle = "#e6c675";
      ctx.strokeStyle = "#090b0f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7);
      ctx.lineTo(sx + 7, sy);
      ctx.lineTo(sx, sy + 7);
      ctx.lineTo(sx - 7, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 10px ui-monospace, Menlo, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#090b0f";
      ctx.fillText(l.label, sx + 11, sy + 1);
      ctx.fillStyle = "#f2d68a";
      ctx.fillText(l.label, sx + 10, sy);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCorridors() {
    for (const c of C.transitCorridors) {
      if (!visibleStrata.has(c.stratum)) continue;
      const st = stratumMap.get(c.stratum);
      ctx.save();
      ctx.globalAlpha = getStratumAlpha(c.stratum);
      ctx.beginPath();
      c.points.forEach((pt, i) => {
        const [sx, sy] = worldToScreen(pt[0], pt[2]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      if (c.kind === "road") {
        ctx.strokeStyle = "rgba(201, 166, 124, 0.18)";
        ctx.lineWidth = Math.max(1.8, c.widthM * view.pxPerM);
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 1.0;
        ctx.stroke();
      } else if (c.kind === "rail") {
        ctx.strokeStyle = c.stratum === "S4" ? "#9bd4f5" : st.color;
        ctx.lineWidth = Math.max(1.3, c.widthM * view.pxPerM * 0.35);
        ctx.setLineDash([7, 4]);
        ctx.stroke();
      } else {
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawParcels() {
    const order = ["S1", "S2", "S3", "S4", "S5"];
    for (const sid of order) {
      if (!visibleStrata.has(sid)) continue;
      const st = stratumMap.get(sid);
      const baseAlpha = getStratumAlpha(sid);
      for (const p of C.parcels) {
        if (p.stratum !== sid) continue;
        const isSel = view.selected?.kind === "parcel" && view.selected.item.id === p.id;
        const isHov = view.hovered?.kind === "parcel" && view.hovered.item.id === p.id;
        ctx.save();
        ctx.globalAlpha = isSel || isHov ? 1.0 : baseAlpha;
        ctx.fillStyle = isHov
          ? "rgba(255, 217, 132, 0.36)"
          : isSel
            ? "rgba(230, 198, 117, 0.28)"
            : st.fill;
        ctx.strokeStyle = isHov ? "#ffd984" : isSel ? "#ffffff" : st.color;
        ctx.lineWidth = isHov ? 2.4 : isSel ? 2.0 : p.category === "hero" ? 1.7 : 1.1;

        if (p.shape === "star5") {
          const [sx, sy] = worldToScreen(p.x, p.z);
          const pr = p.r * view.pxPerM;
          ctx.beginPath();
          ctx.arc(sx, sy, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isHov ? "rgba(255, 217, 132, 0.34)" : "rgba(230, 198, 117, 0.22)";
          drawStar5(p.x, p.z, p.starRadius, p.starRadius * 0.44);
          ctx.fill();
          ctx.stroke();
          for (const frac of [0.34, 0.22, 0.11]) {
            ctx.beginPath();
            ctx.arc(sx, sy, p.r * frac * view.pxPerM, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (p.shape === "circle") {
          const [sx, sy] = worldToScreen(p.x, p.z);
          ctx.beginPath();
          ctx.arc(sx, sy, p.r * view.pxPerM, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          const [sx0, sy0] = worldToScreen(p.x - p.w * 0.5, p.z - p.d * 0.5);
          const sw = p.w * view.pxPerM;
          const sd = p.d * view.pxPerM;
          ctx.fillRect(sx0, sy0, sw, sd);
          ctx.strokeRect(sx0, sy0, sw, sd);
        }
        ctx.restore();
      }
    }
  }

  function drawSkybridges() {
    for (const sb of C.skybridges) {
      if (!visibleStrata.has(sb.stratum)) continue;
      const [x0, y0] = worldToScreen(sb.a[0], sb.a[2]);
      const [x1, y1] = worldToScreen(sb.b[0], sb.b[2]);
      ctx.save();
      ctx.globalAlpha = getStratumAlpha(sb.stratum);
      ctx.strokeStyle = sb.kind === "rail" ? "#f5d78e" : sb.kind === "viewing" ? "#ffffff" : "#8fd1ff";
      ctx.lineWidth = Math.max(1.8, sb.widthM * view.pxPerM * 0.42);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawLifts() {
    for (const l of C.liftShafts) {
      if (!l.strata.some((sid) => visibleStrata.has(sid))) continue;
      const [sx, sy] = worldToScreen(l.x, l.z);
      const isSel = view.selected?.kind === "lift" && view.selected.item.id === l.id;
      const isHov = view.hovered?.kind === "lift" && view.hovered.item.id === l.id;
      const r = isHov ? 6.5 : isSel ? 5.8 : 4.2;
      ctx.save();
      ctx.fillStyle = isHov ? "#ffd984" : isSel ? "#e6c675" : "#13161d";
      ctx.strokeStyle = isHov ? "#ffffff" : "#e6c675";
      ctx.lineWidth = isHov ? 1.8 : 1.2;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      ctx.strokeRect(sx - r, sy - r, r * 2, r * 2);
      ctx.beginPath();
      ctx.moveTo(sx - r, sy - r);
      ctx.lineTo(sx + r, sy + r);
      ctx.moveTo(sx + r, sy - r);
      ctx.lineTo(sx - r, sy + r);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPortals() {
    for (const p of C.portals) {
      if (!visibleStrata.has(p.stratum)) continue;
      const [sx, sy] = worldToScreen(p.pos[0], p.pos[2]);
      const st = stratumMap.get(p.stratum);
      ctx.save();
      ctx.globalAlpha = getStratumAlpha(p.stratum);
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI * 0.25);
      ctx.fillStyle = st.color;
      ctx.fillRect(-2.8, -2.8, 5.6, 5.6);
      ctx.strokeStyle = "#090b0f";
      ctx.lineWidth = 1;
      ctx.strokeRect(-2.8, -2.8, 5.6, 5.6);
      ctx.restore();
    }
  }

  function drawCameras() {
    for (const cam of C.goldenCameras) {
      if (!visibleStrata.has(cam.stratum)) continue;
      const isSel = view.selected?.kind === "camera" && view.selected.item.id === cam.id;
      const isHov = view.hovered?.kind === "camera" && view.hovered.item.id === cam.id;
      const [ex, ey] = worldToScreen(cam.eye[0], cam.eye[2]);
      const dx = cam.target[0] - cam.eye[0];
      const dz = cam.target[2] - cam.eye[2];
      const heading = Math.atan2(dz, dx);
      const halfFovRad = ((cam.hFovDeg * Math.PI) / 180) * 0.5;
      const dist = isSel || isHov ? cam.rangeM : Math.min(cam.rangeM, 95);

      const leftX = cam.eye[0] + Math.cos(heading - halfFovRad) * dist;
      const leftZ = cam.eye[2] + Math.sin(heading - halfFovRad) * dist;
      const rightX = cam.eye[0] + Math.cos(heading + halfFovRad) * dist;
      const rightZ = cam.eye[2] + Math.sin(heading + halfFovRad) * dist;
      const [lx, ly] = worldToScreen(leftX, leftZ);
      const [rx, ry] = worldToScreen(rightX, rightZ);

      ctx.save();
      ctx.globalAlpha = isSel || isHov ? 1.0 : getStratumAlpha(cam.stratum);
      // Blueprint Restraint: 0.08 cone opacity with crisp hairline edges
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fillStyle = isSel || isHov ? "rgba(214, 179, 106, 0.08)" : "rgba(214, 179, 106, 0.025)";
      ctx.fill();
      ctx.strokeStyle = isHov
        ? "#ffd984"
        : isSel
          ? "rgba(214, 179, 106, 0.65)"
          : "rgba(214, 179, 106, 0.24)";
      ctx.lineWidth = isSel || isHov ? 1.05 : 0.7;
      ctx.stroke();

      if (isSel || isHov) {
        const [tx, ty] = worldToScreen(cam.target[0], cam.target[2]);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.arc(ex, ey, isHov ? 6.2 : isSel ? 5.5 : 4.0, 0, Math.PI * 2);
      ctx.fillStyle = isHov ? "#ffd984" : isSel ? "#e6c675" : "#181d26";
      ctx.fill();
      ctx.strokeStyle = isHov ? "#ffffff" : "#e6c675";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCompass() {
    const x = canvas.clientWidth - 36;
    const y = 38;
    ctx.save();
    ctx.strokeStyle = "rgba(230, 198, 117, 0.5)";
    ctx.fillStyle = "#e6c675";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x - 4, y + 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.font = "600 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("N (-Z)", x, y - 19);
    ctx.restore();
  }

  function drawPlayerMarker() {
    if (!playerPose) return;
    const [sx, sy] = worldToScreen(playerPose.x, playerPose.z);
    const dirX = Math.sin(playerPose.yaw);
    const dirZ = -Math.cos(playerPose.yaw);
    const heading = Math.atan2(dirZ, dirX);
    const halfCone = 0.45;
    const coneLen = 40;
    const [lx, ly] = worldToScreen(
      playerPose.x + Math.cos(heading - halfCone) * coneLen,
      playerPose.z + Math.sin(heading - halfCone) * coneLen
    );
    const [rx, ry] = worldToScreen(
      playerPose.x + Math.cos(heading + halfCone) * coneLen,
      playerPose.z + Math.sin(heading + halfCone) * coneLen
    );
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(lx, ly);
    ctx.lineTo(rx, ry);
    ctx.closePath();
    ctx.fillStyle = "rgba(111, 211, 150, 0.20)";
    ctx.fill();
    ctx.strokeStyle = "#6fd396";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx, sy, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = "#6fd396";
    ctx.fill();
    ctx.strokeStyle = "#090b0f";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawSimAgents() {
    const sim = globalThis.METROPOLIS_SIM;
    if (!sim) return;
    ctx.save();
    for (const tr of sim.getTrains()) {
      const [sx, sy] = worldToScreen(tr.x, tr.z);
      ctx.fillStyle = "#ffdfa8";
      ctx.strokeStyle = "#090b0f";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const car of sim.getCars()) {
      const [sx, sy] = worldToScreen(car.x, car.z);
      ctx.fillStyle = "#86b8d9";
      ctx.fillRect(sx - 2.8, sy - 2.8, 5.6, 5.6);
    }
    ctx.restore();
  }

  function updateHoverTooltip() {
    if (!tooltipEl) return;
    const hit = view.hovered;
    if (!hit || view.dragging) {
      tooltipEl.hidden = true;
      return;
    }
    let html = "";
    if (hit.kind === "parcel") {
      const p = hit.item;
      const st = stratumMap.get(p.stratum);
      html = `<div><strong>${p.name}</strong></div><div>${st.roman} · ${st.name} · ${p.baseY}m → ${p.roofY >= 0 ? "+" : ""}${p.roofY}m</div>`;
    } else if (hit.kind === "camera") {
      const c = hit.item;
      html = `<div><strong>${c.id} · ${c.name}</strong></div><div>${c.stratum} · Eye ${c.eye[1]}m · 1.33:1 (${c.vFovDeg}°)</div>`;
    } else if (hit.kind === "lift") {
      const l = hit.item;
      html = `<div><strong>${l.name}</strong></div><div>Lift · ${l.strata.join("→")} · ${l.yMin}m to +${l.yMax}m</div>`;
    }
    tooltipEl.innerHTML = html;
    tooltipEl.hidden = false;
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    const tx = Math.min(cw - 220, Math.max(10, view.hoverScreen[0] + 14));
    const ty = Math.min(ch - 52, Math.max(10, view.hoverScreen[1] - 18));
    tooltipEl.style.left = `${tx}px`;
    tooltipEl.style.top = `${ty}px`;
  }

  function render() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#090b0f";
    ctx.fillRect(0, 0, w, h);

    placedLabels = [];

    if (layers.grid) drawGrid();
    drawRing2Fabric();
    drawMasterplanDistricts();
    if (layers.corridors) drawCorridors();
    drawParcels();
    if (layers.skybridges) drawSkybridges();
    if (layers.portals) drawPortals();
    if (layers.lifts) drawLifts();
    if (layers.cameras) drawCameras();
    drawSimAgents();
    drawPlayerMarker();
    drawLabelsPass();
    drawCompass();
    updateScaleBar();
    updateHoverTooltip();
  }

  // ---------------------------------------------------------------------------
  // HIT TESTING & INSPECTOR DOSSIER
  // ---------------------------------------------------------------------------
  function hitTest(wx, wz) {
    const pickR = Math.max(8 / view.pxPerM, 5);
    if (layers.cameras) {
      for (const cam of C.goldenCameras) {
        if (!visibleStrata.has(cam.stratum)) continue;
        if (Math.hypot(wx - cam.eye[0], wz - cam.eye[2]) <= pickR) {
          return { kind: "camera", item: cam };
        }
      }
    }
    if (layers.lifts) {
      for (const l of C.liftShafts) {
        if (!l.strata.some((sid) => visibleStrata.has(sid))) continue;
        if (Math.hypot(wx - l.x, wz - l.z) <= pickR) {
          return { kind: "lift", item: l };
        }
      }
    }
    const order = ["S5", "S4", "S3", "S2", "S1", "S0"];
    for (const sid of order) {
      if (!visibleStrata.has(sid)) continue;
      for (const p of C.parcels) {
        if (p.stratum !== sid) continue;
        if (p.shape === "circle" || p.shape === "star5") {
          if (Math.hypot(wx - p.x, wz - p.z) <= p.r) return { kind: "parcel", item: p };
        } else {
          if (Math.abs(wx - p.x) <= p.w * 0.5 && Math.abs(wz - p.z) <= p.d * 0.5) {
            return { kind: "parcel", item: p };
          }
        }
      }
    }
    return null;
  }

  function renderDossier() {
    const el = document.getElementById("dossier-body");
    const sel = view.selected;
    if (!sel) {
      el.innerHTML = `<p class="muted">Click any landmark parcel, Golden Camera, or lift shaft to inspect its contract metadata.</p>`;
      return;
    }

    if (sel.kind === "parcel") {
      const p = sel.item;
      const st = stratumMap.get(p.stratum);
      const portals = C.portals.filter((pt) => pt.parcelId === p.id);
      const dims = p.shape === "rect" ? `${p.w} × ${p.d} m` : `R = ${p.r} m`;
      el.innerHTML = `
        <div class="dossier-title">${p.name}</div>
        <div class="dossier-german">${p.german}</div>
        <div class="badge-row">
          <span class="badge ${p.provenance}">${p.provLabel}</span>
          <span class="badge">${st.roman} · ${p.stratum}</span>
          <span class="badge">${p.baseY}m → ${p.roofY >= 0 ? "+" : ""}${p.roofY}m</span>
        </div>
        <p>${p.desc}</p>
        <div class="meta-table">
          <span class="meta-k">ID</span><span><code>${p.id}</code></span>
          <span class="meta-k">Center</span><span>X ${p.x} m, Z ${p.z} m</span>
          <span class="meta-k">Footprint</span><span>${dims} (${p.shape})</span>
          <span class="meta-k">Designers</span><span>${p.designer}</span>
          <span class="meta-k">Craft</span><span>${p.technique}</span>
          <span class="meta-k">Portals</span><span>${portals.length ? portals.map((x) => x.id).join(", ") : "None (exterior mass)"}</span>
        </div>
      `;
    } else if (sel.kind === "camera") {
      const cam = sel.item;
      el.innerHTML = `
        <div class="dossier-title">${cam.id} · ${cam.name}</div>
        <div class="badge-row">
          <span class="badge verified">1.33:1 Academy</span>
          <span class="badge">${cam.stratum}</span>
          <span class="badge">vFOV ${cam.vFovDeg}° / hFOV ${cam.hFovDeg}°</span>
        </div>
        <p>${cam.note}</p>
        <div class="meta-table">
          <span class="meta-k">Eye (m)</span><span>(${cam.eye.join(", ")})</span>
          <span class="meta-k">Target (m)</span><span>(${cam.target.join(", ")})</span>
          <span class="meta-k">Sightline</span><span>${cam.rangeM} m cone</span>
        </div>
      `;
    } else if (sel.kind === "lift") {
      const l = sel.item;
      el.innerHTML = `
        <div class="dossier-title">${l.name}</div>
        <div class="badge-row">
          <span class="badge inferred">Vertical Lift Shaft</span>
          <span class="badge">${l.strata.join(" → ")}</span>
        </div>
        <div class="meta-table">
          <span class="meta-k">ID</span><span><code>${l.id}</code></span>
          <span class="meta-k">Shaft (m)</span><span>X ${l.x} m, Z ${l.z} m</span>
          <span class="meta-k">Vertical</span><span>${l.yMin} m → ${l.yMax} m</span>
          <span class="meta-k">Stops</span><span>${l.stops.map((y) => `${y}m`).join(" · ")}</span>
        </div>
      `;
    }
  }

  // ---------------------------------------------------------------------------
  // UI WIRING
  // ---------------------------------------------------------------------------
  function buildControls() {
    const stWrap = document.getElementById("strata-toggles");
    for (const s of C.strata) {
      const row = document.createElement("label");
      row.className = "toggle-row";
      row.innerHTML = `
        <input type="checkbox" checked data-stratum="${s.id}">
        <span class="swatch" style="background:${s.color}"></span>
        <span class="toggle-meta">
          <span class="toggle-title">${s.roman} · ${s.name}</span>
          <span class="toggle-sub">${s.yMin >= 0 ? "+" : ""}${s.yMin}m to ${s.yMax >= 0 ? "+" : ""}${s.yMax}m</span>
        </span>
      `;
      row.querySelector("input").addEventListener("change", (e) => {
        if (e.target.checked) visibleStrata.add(s.id);
        else visibleStrata.delete(s.id);
        render();
      });
      row.addEventListener("mouseenter", () => {
        view.hoveredStratumToggle = s.id;
        render();
      });
      row.addEventListener("mouseleave", () => {
        view.hoveredStratumToggle = null;
        render();
      });
      stWrap.appendChild(row);
    }

    document.getElementById("btn-all-strata").addEventListener("click", () => {
      const allOn = visibleStrata.size === C.strata.length;
      stWrap.querySelectorAll("input").forEach((inp) => {
        inp.checked = !allOn;
        if (!allOn) visibleStrata.add(inp.dataset.stratum);
        else visibleStrata.delete(inp.dataset.stratum);
      });
      render();
    });

    const layerDefs = [
      ["corridors", "Road & Rail Loops", "#c9a67c"],
      ["skybridges", "Skybridge Links", "#8fd1ff"],
      ["lifts", "Vertical Lift Shafts", "#e6c675"],
      ["portals", "20 Interior Portals", "#6fd396"],
      ["cameras", "Golden Camera Cones (1.33:1)", "#e6c675"],
      ["labels", "Parcel Labels & Elevations", "#9aa0ad"],
      ["grid", "Metric Grid", "#555c68"],
    ];
    const layWrap = document.getElementById("layer-toggles");
    for (const [key, label, color] of layerDefs) {
      const row = document.createElement("label");
      row.className = "toggle-row";
      row.innerHTML = `
        <input type="checkbox" checked data-layer="${key}">
        <span class="swatch" style="background:${color}"></span>
        <span class="toggle-title">${label}</span>
      `;
      row.querySelector("input").addEventListener("change", (e) => {
        layers[key] = e.target.checked;
        render();
      });
      layWrap.appendChild(row);
    }

    const camWrap = document.getElementById("camera-list");
    for (const cam of C.goldenCameras) {
      const btn = document.createElement("button");
      btn.className = "cam-btn";
      btn.dataset.camId = cam.id;
      btn.innerHTML = `<span class="cam-id">${cam.id}</span><span class="cam-name">${cam.name}</span>`;
      btn.addEventListener("click", () => focusCamera(cam));
      camWrap.appendChild(btn);
    }
    syncCameraButtons();

    const badge = document.getElementById("sanity-badge");
    const badgeText = document.getElementById("sanity-text");
    if (report.ok) {
      badgeText.textContent = `CONTRACT OK · ${report.overlapCount} OVERLAPS · ${report.closedLoopCount}/${report.corridorCount} LOOPS CLOSED · MAX GRADE ${report.maxRoadGradePct}%`;
    } else {
      badge.classList.add("fail");
      badgeText.textContent = `CONTRACT FAIL · ${report.errors.length} ERROR(S) — SEE CONSOLE`;
    }
    badge.addEventListener("click", openLedger);

    const statsEl = document.getElementById("contract-stats");
    const stats = [
      [report.parcelCount, "Parcels"],
      [report.portalCount, "Film Portals"],
      [`${report.closedLoopCount}/${report.corridorCount}`, "Closed Loops"],
      [report.skybridgeCount, "Skybridges"],
      [report.liftCount, "Lift Shafts"],
      [report.cameraCount, "Golden Cams"],
      [`${report.maxRoadGradePct}%`, "Max Road Grade"],
      [`${report.bedrockClearanceM} m`, "S1–S2 Bedrock"],
    ];
    statsEl.innerHTML = stats
      .map(([v, l]) => `<div class="stat-card"><div class="stat-val">${v}</div><div class="stat-lbl">${l}</div></div>`)
      .join("");

    document.getElementById("btn-fit").addEventListener("click", fitPlan);
    document.getElementById("btn-canyon").addEventListener("click", () => focusCamera(C.goldenCameras[0]));
    document.getElementById("btn-zoom-in").addEventListener("click", () => {
      view.pxPerM = Math.min(8, view.pxPerM * 1.25);
      render();
    });
    document.getElementById("btn-zoom-out").addEventListener("click", () => {
      view.pxPerM = Math.max(0.08, view.pxPerM / 1.25);
      render();
    });

    document.getElementById("btn-ledger").addEventListener("click", openLedger);
    document.getElementById("close-ledger").addEventListener("click", () => {
      document.getElementById("ledger-modal").hidden = true;
    });
    document.getElementById("ledger-modal").addEventListener("click", (e) => {
      if (e.target.id === "ledger-modal") e.target.hidden = true;
    });
  }

  function syncCameraButtons() {
    const activeId = view.selected?.kind === "camera" ? view.selected.item.id : null;
    document.querySelectorAll(".cam-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.camId === activeId);
    });
  }

  function openLedger() {
    const body = document.getElementById("ledger-body");
    body.innerHTML = `
      <h3>Governing Mission</h3>
      <p>${C.provenanceLedger.mission}</p>
      <h3>Evidence Hierarchy</h3>
      <ul>${C.provenanceLedger.evidenceHierarchy.map((line) => `<li>${line}</li>`).join("")}</ul>
      <h3>Critical Assessment</h3>
      <p>${C.provenanceLedger.criticalAssessment}</p>
      <h3>Automated Contract Validation (${report.ok ? "PASS" : "FAIL"})</h3>
      <p>Parcels: ${report.parcelCount} · Overlaps: ${report.overlapCount} · Tight Clearances (&lt;${C.scale.minParcelClearanceM} m): ${report.tightClearanceCount} · Closed Transit Loops: ${report.closedLoopCount}/${report.corridorCount} · Max Road Grade: ${report.maxRoadGradePct}% · Max Adhesion Rail Grade: ${report.maxAdhesionRailGradePct}% · S1–S2 Bedrock Clearance: ${report.bedrockClearanceM} m.</p>
      ${report.errors.length ? `<p style="color:#ef6f6c">Errors: ${report.errors.join("; ")}</p>` : `<p style="color:#6fd396">Zero spatial or engineering violations detected.</p>`}
    `;
    document.getElementById("ledger-modal").hidden = false;
  }

  // ---------------------------------------------------------------------------
  // PAN / ZOOM / HOVER / CLICK EVENTS
  // ---------------------------------------------------------------------------
  canvas.addEventListener("mousedown", (e) => {
    view.dragging = true;
    view.dragStartX = e.clientX;
    view.dragStartY = e.clientY;
    view.dragStartCx = view.cx;
    view.dragStartCz = view.cz;
  });

  window.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const inside = rect.width > 0 && sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height;
    if (inside) {
      const [wx, wz] = screenToWorld(sx, sy);
      view.hoverWorld = [wx, wz];
      view.hoverScreen = [sx, sy];
      document.getElementById("coords-readout").textContent = `X: ${wx.toFixed(1)} m · Z: ${wz.toFixed(1)} m · Zoom: ${view.pxPerM.toFixed(2)} px/m`;
      if (!view.dragging) {
        const hit = hitTest(wx, wz);
        const prevId = view.hovered ? `${view.hovered.kind}:${view.hovered.item.id}` : null;
        const nextId = hit ? `${hit.kind}:${hit.item.id}` : null;
        view.hovered = hit;
        if (prevId !== nextId) render();
        else updateHoverTooltip();
      }
    } else if (view.hovered) {
      view.hovered = null;
      render();
    }
    if (view.dragging) {
      view.cx = view.dragStartCx - (e.clientX - view.dragStartX) / view.pxPerM;
      view.cz = view.dragStartCz - (e.clientY - view.dragStartY) / view.pxPerM;
      render();
    }
  });

  window.addEventListener("mouseup", (e) => {
    if (!view.dragging) return;
    const moved = Math.hypot(e.clientX - view.dragStartX, e.clientY - view.dragStartY);
    view.dragging = false;
    if (moved < 4) {
      const rect = canvas.getBoundingClientRect();
      const [wx, wz] = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      const hit = hitTest(wx, wz);
      if (hit) {
        view.selected = hit;
        renderDossier();
        syncCameraButtons();
        render();
      }
    }
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const [beforeX, beforeZ] = screenToWorld(sx, sy);
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      view.pxPerM = Math.max(0.08, Math.min(8, view.pxPerM * factor));
      const [afterX, afterZ] = screenToWorld(sx, sy);
      view.cx += beforeX - afterX;
      view.cz += beforeZ - afterZ;
      render();
    },
    { passive: false }
  );

  window.addEventListener("resize", render);

  buildControls();
  renderDossier();
  fitPlan();
})();

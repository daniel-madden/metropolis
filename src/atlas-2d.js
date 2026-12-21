/**
 * METROPOLIS (1927) — v4.0 2D MASTER PLAN & SPATIAL ATLAS (Step 2)
 *
 * Pure 2D Canvas architectural site plan reading EXCLUSIVELY from
 * globalThis.METROPOLIS_CONTRACT (src/world-contract.js).
 * ZERO hardcoded world coordinates. ZERO WebGL / 3D code.
 */
(function () {
  "use strict";

  const C = globalThis.METROPOLIS_CONTRACT;
  if (!C) {
    throw new Error("METROPOLIS_CONTRACT is required before atlas-2d.js");
  }

  const canvas = document.getElementById("atlas-canvas");
  const ctx = canvas.getContext("2d");

  const stratumMap = new Map(C.strata.map((s) => [s.id, s]));
  const parcelMap = new Map(C.parcels.map((p) => [p.id, p]));

  // Initial viewport derived purely from contract bounds (no magic coordinates).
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

  // Run automated World Contract sanity checks and print to console.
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

  // Expose read-only diagnostic handle for automated Gate 2/3 verification.
  globalThis.METROPOLIS_ATLAS = {
    contract: C,
    report,
    getView: () => ({ cx: view.cx, cz: view.cz, pxPerM: view.pxPerM }),
    fitPlan,
    focusCamera,
    render,
    setPlayerPose(x, y, z, yawRad) {
      playerPose = { x, y, z, yaw: yawRad };
      if (!document.getElementById("atlas-view")?.hidden) render();
    },
  };

  // ---------------------------------------------------------------------------
  // COORDINATE TRANSFORMS (World metres <-> Canvas CSS pixels)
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

  function fitPlan() {
    const w = Math.max(canvas.clientWidth, 320);
    const h = Math.max(canvas.clientHeight, 240);
    const pad = 0.88;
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

  // ---------------------------------------------------------------------------
  // METRIC SCALE BAR
  // ---------------------------------------------------------------------------
  function updateScaleBar() {
    const targetPx = 110;
    const rawM = targetPx / view.pxPerM;
    const steps = [5, 10, 20, 25, 50, 100, 200, 250, 500];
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
  // DRAWING HELPERS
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
    const step = view.pxPerM > 2.2 ? 20 : view.pxPerM > 0.9 ? 50 : 100;

    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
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

    // Principal north-south canyon axis (X = 0) and Babel meridian
    const [ax0] = worldToScreen(0, 0);
    ctx.strokeStyle = "rgba(230, 198, 117, 0.14)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ax0, 0);
    ctx.lineTo(ax0, h);
    ctx.stroke();
    ctx.restore();
  }

  function drawCorridors() {
    for (const c of C.transitCorridors) {
      if (!visibleStrata.has(c.stratum)) continue;
      const st = stratumMap.get(c.stratum);
      ctx.save();
      ctx.beginPath();
      c.points.forEach((pt, i) => {
        const [sx, sy] = worldToScreen(pt[0], pt[2]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      if (c.kind === "road") {
        ctx.strokeStyle = "rgba(201, 166, 124, 0.22)";
        ctx.lineWidth = Math.max(2, c.widthM * view.pxPerM);
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (c.kind === "rail") {
        ctx.strokeStyle = c.stratum === "S4" ? "#9bd4f5" : st.color;
        ctx.lineWidth = Math.max(1.5, c.widthM * view.pxPerM * 0.35);
        ctx.setLineDash([7, 4]);
        ctx.stroke();
      } else {
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawParcels() {
    // Draw from deepest stratum (S1) upward to pinnacle (S5).
    const order = ["S1", "S2", "S3", "S4", "S5"];
    for (const sid of order) {
      if (!visibleStrata.has(sid)) continue;
      const st = stratumMap.get(sid);
      for (const p of C.parcels) {
        if (p.stratum !== sid) continue;
        const isSel = view.selected?.kind === "parcel" && view.selected.item.id === p.id;
        ctx.save();
        ctx.fillStyle = isSel ? "rgba(230, 198, 117, 0.32)" : st.fill;
        ctx.strokeStyle = isSel ? "#ffffff" : st.color;
        ctx.lineWidth = isSel ? 2.2 : p.category === "hero" ? 2.0 : 1.3;

        if (p.shape === "star5") {
          const [sx, sy] = worldToScreen(p.x, p.z);
          const pr = p.r * view.pxPerM;
          ctx.beginPath();
          ctx.arc(sx, sy, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Cantilevered 5-pointed star airfield deck
          ctx.fillStyle = "rgba(230, 198, 117, 0.26)";
          drawStar5(p.x, p.z, p.starRadius, p.starRadius * 0.44);
          ctx.fill();
          ctx.stroke();
          // Concentric 3-drum crown rings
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

        if (layers.labels && view.pxPerM >= 0.48) {
          const [lx, ly] = worldToScreen(p.x, p.z);
          ctx.font = p.category === "hero" ? "600 11px var(--font-mono)" : "10px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = isSel ? "#ffffff" : "#eae6dc";
          const shortName = p.name.length > 24 && view.pxPerM < 1.3 ? p.id.replace(/_/g, " ") : p.name;
          ctx.fillText(shortName, lx, ly - 5);
          ctx.fillStyle = st.color;
          ctx.font = "9px monospace";
          ctx.fillText(`${p.roofY >= 0 ? "+" : ""}${p.roofY}m`, lx, ly + 6);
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
      ctx.strokeStyle = sb.kind === "rail" ? "#f5d78e" : sb.kind === "viewing" ? "#ffffff" : "#8fd1ff";
      ctx.lineWidth = Math.max(2, sb.widthM * view.pxPerM * 0.45);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Anchor nodes
      ctx.fillStyle = "#090b0f";
      for (const [ax, ay] of [[x0, y0], [x1, y1]]) {
        ctx.beginPath();
        ctx.arc(ax, ay, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawLifts() {
    for (const l of C.liftShafts) {
      if (!l.strata.some((sid) => visibleStrata.has(sid))) continue;
      const [sx, sy] = worldToScreen(l.x, l.z);
      const isSel = view.selected?.kind === "lift" && view.selected.item.id === l.id;
      const r = isSel ? 6 : 4.5;
      ctx.save();
      ctx.fillStyle = isSel ? "#e6c675" : "#13161d";
      ctx.strokeStyle = "#e6c675";
      ctx.lineWidth = 1.4;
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
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI * 0.25);
      ctx.fillStyle = st.color;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.strokeStyle = "#090b0f";
      ctx.lineWidth = 1;
      ctx.strokeRect(-3, -3, 6, 6);
      ctx.restore();
    }
  }

  function drawCameras() {
    for (const cam of C.goldenCameras) {
      if (!visibleStrata.has(cam.stratum)) continue;
      const isSel = view.selected?.kind === "camera" && view.selected.item.id === cam.id;
      const [ex, ey] = worldToScreen(cam.eye[0], cam.eye[2]);
      const dx = cam.target[0] - cam.eye[0];
      const dz = cam.target[2] - cam.eye[2];
      const heading = Math.atan2(dz, dx);
      const halfFovRad = ((cam.hFovDeg * Math.PI) / 180) * 0.5;
      const dist = isSel ? cam.rangeM : Math.min(cam.rangeM, 130);

      const leftX = cam.eye[0] + Math.cos(heading - halfFovRad) * dist;
      const leftZ = cam.eye[2] + Math.sin(heading - halfFovRad) * dist;
      const rightX = cam.eye[0] + Math.cos(heading + halfFovRad) * dist;
      const rightZ = cam.eye[2] + Math.sin(heading + halfFovRad) * dist;
      const [lx, ly] = worldToScreen(leftX, leftZ);
      const [rx, ry] = worldToScreen(rightX, rightZ);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.closePath();
      ctx.fillStyle = isSel ? "rgba(230, 198, 117, 0.16)" : "rgba(230, 198, 117, 0.05)";
      ctx.fill();
      ctx.strokeStyle = isSel ? "rgba(230, 198, 117, 0.9)" : "rgba(230, 198, 117, 0.35)";
      ctx.lineWidth = isSel ? 1.6 : 1;
      ctx.stroke();

      // Center sightline ray
      if (isSel) {
        const [tx, ty] = worldToScreen(cam.target[0], cam.target[2]);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Camera pin
      ctx.beginPath();
      ctx.arc(ex, ey, isSel ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? "#e6c675" : "#181d26";
      ctx.fill();
      ctx.strokeStyle = "#e6c675";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = "600 10px monospace";
      ctx.fillStyle = isSel ? "#ffffff" : "#e6c675";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(cam.id, ex + 8, ey - 3);
      ctx.restore();
    }
  }

  function drawCompass() {
    const x = canvas.clientWidth - 36;
    const y = 38;
    ctx.save();
    ctx.strokeStyle = "rgba(230, 198, 117, 0.5)";
    ctx.fillStyle = "#e6c675";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 13);
    ctx.lineTo(x - 4, y + 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.font = "600 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("N (-Z)", x, y - 20);
    ctx.restore();
  }

  function drawPlayerMarker() {
    if (!playerPose) return;
    const [sx, sy] = worldToScreen(playerPose.x, playerPose.z);
    // Convention: yaw = 0 faces -Z (North), +yaw rotates clockwise toward +X (East)
    const dirX = Math.sin(playerPose.yaw);
    const dirZ = -Math.cos(playerPose.yaw);
    const heading = Math.atan2(dirZ, dirX);
    const halfCone = 0.45;
    const coneLen = 42;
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
    ctx.fillStyle = "rgba(111, 211, 150, 0.24)";
    ctx.fill();
    ctx.strokeStyle = "#6fd396";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#6fd396";
    ctx.fill();
    ctx.strokeStyle = "#090b0f";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.font = "600 10px monospace";
    ctx.fillStyle = "#6fd396";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`PLAYER (${playerPose.y.toFixed(1)}m)`, sx + 8, sy + 4);
    ctx.restore();
  }

  function drawSimAgents() {
    const sim = globalThis.METROPOLIS_SIM;
    if (!sim) return;
    ctx.save();
    // Moving trains (bright cyan/gold pills)
    for (const tr of sim.getTrains()) {
      const [sx, sy] = worldToScreen(tr.x, tr.z);
      ctx.fillStyle = "#ffdfa8";
      ctx.strokeStyle = "#090b0f";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Driveable motorcars (small amber diamonds)
    for (const car of sim.getCars()) {
      const [sx, sy] = worldToScreen(car.x, car.z);
      ctx.fillStyle = "#86b8d9";
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
    }
    ctx.restore();
  }

  function drawRing2Fabric() {
    const fab = globalThis.METROPOLIS_FABRIC;
    if (!fab) return;
    const [cx, cz] = fab.center;
    const [scx, scz] = worldToScreen(cx, cz);
    ctx.save();
    // Subtle concentric ring avenues & radial spokes
    ctx.strokeStyle = "rgba(201, 166, 124, 0.14)";
    ctx.lineWidth = 1;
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
    // Subtle Ring 2 city block footprints
    ctx.fillStyle = "rgba(126, 182, 217, 0.08)";
    ctx.strokeStyle = "rgba(126, 182, 217, 0.22)";
    ctx.lineWidth = 0.8;
    for (const blk of fab.getRing2Blocks()) {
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
    ctx.restore();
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

    if (layers.grid) drawGrid();
    drawRing2Fabric();
    if (layers.corridors) drawCorridors();
    drawParcels();
    if (layers.skybridges) drawSkybridges();
    if (layers.portals) drawPortals();
    if (layers.lifts) drawLifts();
    if (layers.cameras) drawCameras();
    drawSimAgents();
    drawPlayerMarker();
    drawCompass();
    updateScaleBar();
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
    // Check parcels top-down (S5 -> S1)
    const order = ["S5", "S4", "S3", "S2", "S1"];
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
    // Strata toggles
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

    // Infrastructure layer toggles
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

    // Golden Camera buttons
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

    // Sanity badge
    const badge = document.getElementById("sanity-badge");
    const badgeText = document.getElementById("sanity-text");
    if (report.ok) {
      badgeText.textContent = `CONTRACT OK · ${report.overlapCount} OVERLAPS · ${report.closedLoopCount}/${report.corridorCount} LOOPS CLOSED · MAX GRADE ${report.maxRoadGradePct}%`;
    } else {
      badge.classList.add("fail");
      badgeText.textContent = `CONTRACT FAIL · ${report.errors.length} ERROR(S) — SEE CONSOLE`;
    }
    badge.addEventListener("click", openLedger);

    // Contract stats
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

    // Top buttons
    document.getElementById("btn-fit").addEventListener("click", fitPlan);
    document.getElementById("btn-canyon").addEventListener("click", () => focusCamera(C.goldenCameras[0]));
    document.getElementById("btn-zoom-in").addEventListener("click", () => {
      view.pxPerM = Math.min(8, view.pxPerM * 1.25);
      render();
    });
    document.getElementById("btn-zoom-out").addEventListener("click", () => {
      view.pxPerM = Math.max(0.25, view.pxPerM / 1.25);
      render();
    });

    // Ledger modal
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
  // PAN / ZOOM / CLICK EVENTS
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
    if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
      const [wx, wz] = screenToWorld(sx, sy);
      view.hoverWorld = [wx, wz];
      document.getElementById("coords-readout").textContent = `X: ${wx.toFixed(1)} m · Z: ${wz.toFixed(1)} m`;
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

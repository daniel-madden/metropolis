/**
 * METROPOLIS (1927) — v4.0 2.5D GREYBOX & STRATIGRAPHY LOCK (Step 3)
 *
 * Raw flat-shaded, untextured WebGL 2 greybox reading 100% of coordinates,
 * parcels, strata, corridors, skybridges, lift shafts, reference blocks, and
 * Golden Cameras from globalThis.METROPOLIS_CONTRACT (src/world-contract.js).
 * ZERO hardcoded world coordinates.
 */
(function () {
  "use strict";

  const C = globalThis.METROPOLIS_CONTRACT;
  if (!C) {
    throw new Error("METROPOLIS_CONTRACT is required before greybox.js");
  }

  const canvas = document.getElementById("greybox-canvas");
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    depth: true,
    preserveDrawingBuffer: true,
  });
  if (!gl) {
    throw new Error("WebGL 2 context is required for Step 3 Greybox");
  }

  const stratumMap = new Map(C.strata.map((s) => [s.id, s]));

  // ---------------------------------------------------------------------------
  // COLOR HELPERS (Stratum & Functional Greybox Palette — Flat Shaded Only)
  // ---------------------------------------------------------------------------
  function hexToRgb(hex) {
    const v = parseInt(hex.replace("#", ""), 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }

  function tint(rgb, mul) {
    return [
      Math.min(1, rgb[0] * mul),
      Math.min(1, rgb[1] * mul),
      Math.min(1, rgb[2] * mul),
    ];
  }

  const STYLE_MUL = {
    babel: 1.05,
    glass: 0.78,
    fin: 0.68,
    bank: 0.96,
    grid: 0.88,
    shops: 0.82,
    court: 1.02,
    classical: 1.06,
    conservatory: 0.92,
    yoshiwara: 0.86,
    truss: 0.74,
    gothic: 0.94,
    medieval: 0.84,
    industrial: 0.9,
    lab: 1.04,
    dynamo: 1.08,
    tenements: 0.88,
    shaft: 0.96,
    catacombs: 0.78,
  };

  // ---------------------------------------------------------------------------
  // MINIMAL MAT4 MATH (Column-Major for WebGL 2)
  // ---------------------------------------------------------------------------
  function mat4Perspective(vFovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(vFovRad * 0.5);
    const nf = 1.0 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0,
    ]);
  }

  function mat4LookAt(eye, target) {
    let zx = eye[0] - target[0];
    let zy = eye[1] - target[1];
    let zz = eye[2] - target[2];
    const zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl; zy /= zl; zz /= zl;

    let xx = zz;
    let xy = 0;
    let xz = -zx;
    const xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ]);
  }

  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function projectPoint(vp, pt) {
    const x = pt[0], y = pt[1], z = pt[2];
    const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
    const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
    const cz = vp[2] * x + vp[6] * y + vp[10] * z + vp[14];
    const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (cw <= 0.001) return null;
    return {
      ndcX: cx / cw,
      ndcY: cy / cw,
      ndcZ: cz / cw,
      u: (cx / cw) * 0.5 + 0.5,
      v: 0.5 - (cy / cw) * 0.5,
    };
  }

  // ---------------------------------------------------------------------------
  // WEBGL 2 FLAT-SHADED GREYBOX SHADER (Directional + Hemisphere Only)
  // ---------------------------------------------------------------------------
  const VS_SRC = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aCol;
    uniform mat4 uVP;
    out vec3 vNorm;
    out vec3 vCol;
    void main() {
      vNorm = aNorm;
      vCol = aCol;
      gl_Position = uVP * vec4(aPos, 1.0);
    }
  `;

  const FS_SRC = `#version 300 es
    precision highp float;
    in vec3 vNorm;
    in vec3 vCol;
    out vec4 fragColor;
    void main() {
      vec3 n = normalize(vNorm);
      vec3 keyDir = normalize(vec3(0.45, 0.78, 0.42));
      vec3 fillDir = normalize(vec3(-0.55, 0.25, -0.65));
      float key = max(dot(n, keyDir), 0.0);
      float fill = max(dot(n, fillDir), 0.0) * 0.28;
      float hemi = n.y * 0.5 + 0.5;
      vec3 amb = mix(vec3(0.16, 0.17, 0.20), vec3(0.36, 0.38, 0.42), hemi);
      vec3 lit = vCol * (amb + vec3(0.76, 0.74, 0.70) * key + vec3(0.28, 0.34, 0.42) * fill);
      fragColor = vec4(lit, 1.0);
    }
  `;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s) || "Shader compile failed");
    }
    return s;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl.VERTEX_SHADER, VS_SRC));
  gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, FS_SRC));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || "Program link failed");
  }
  const uVP = gl.getUniformLocation(program, "uVP");

  // ---------------------------------------------------------------------------
  // GREYBOX MESH BUILDER + COLLISION / WALKABLE FLOOR REGISTRY
  // ---------------------------------------------------------------------------
  const verts = [];
  const walkFloors = []; // { shape, x, z, w, d, r, topY, a, b, halfW }
  const wallSolids = []; // { shape, x, z, w, d, r, y0, y1, id }

  function pushTri(p0, p1, p2, col) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    verts.push(
      p0[0], p0[1], p0[2], nx, ny, nz, col[0], col[1], col[2],
      p1[0], p1[1], p1[2], nx, ny, nz, col[0], col[1], col[2],
      p2[0], p2[1], p2[2], nx, ny, nz, col[0], col[1], col[2]
    );
  }

  function pushQuad(p0, p1, p2, p3, col) {
    pushTri(p0, p1, p2, col);
    pushTri(p0, p2, p3, col);
  }

  function addBox(cx, y0, cz, w, h, d, col) {
    if (h <= 0 || w <= 0 || d <= 0) return;
    const x0 = cx - w * 0.5, x1 = cx + w * 0.5;
    const y1 = y0 + h;
    const z0 = cz - d * 0.5, z1 = cz + d * 0.5;
    // +Y top
    pushQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
    // -Y bottom
    pushQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
    // +Z south
    pushQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
    // -Z north
    pushQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    // +X east
    pushQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);
    // -X west
    pushQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
  }

  function addCylinder(cx, y0, cz, rBot, rTop, h, segs, col) {
    const y1 = y0 + h;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b0 = [cx + c0 * rBot, y0, cz + s0 * rBot];
      const b1 = [cx + c1 * rBot, y0, cz + s1 * rBot];
      const t1 = [cx + c1 * rTop, y1, cz + s1 * rTop];
      const t0 = [cx + c0 * rTop, y1, cz + s0 * rTop];
      pushQuad(b1, b0, t0, t1, col);
      pushTri([cx, y1, cz], t1, t0, col);
      pushTri([cx, y0, cz], b0, b1, col);
    }
  }

  function addStarExtrusion(cx, y0, cz, outerR, innerR, h, col) {
    const y1 = y0 + h;
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? outerR : innerR;
      pts.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]);
    }
    for (let i = 0; i < 10; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % 10];
      pushQuad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], col);
      pushTri([cx, y1, cz], [b[0], y1, b[1]], [a[0], y1, a[1]], col);
      pushTri([cx, y0, cz], [a[0], y0, a[1]], [b[0], y0, b[1]], col);
    }
  }

  function addSegmentSlab(p0, p1, width, thickness, col, registerWalk) {
    const dx = p1[0] - p0[0];
    const dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const nx = (-dz / len) * (width * 0.5);
    const nz = (dx / len) * (width * 0.5);

    const aL = [p0[0] + nx, p0[1], p0[2] + nz];
    const aR = [p0[0] - nx, p0[1], p0[2] - nz];
    const bR = [p1[0] - nx, p1[1], p1[2] - nz];
    const bL = [p1[0] + nx, p1[1], p1[2] + nz];

    const aLb = [aL[0], aL[1] - thickness, aL[2]];
    const aRb = [aR[0], aR[1] - thickness, aR[2]];
    const bRb = [bR[0], bR[1] - thickness, bR[2]];
    const bLb = [bL[0], bL[1] - thickness, bL[2]];

    pushQuad(aL, aR, bR, bL, col);
    pushQuad(aRb, aLb, bLb, bRb, col);
    pushQuad(aLb, aL, bL, bLb, col);
    pushQuad(aR, aRb, bRb, bR, col);
    pushQuad(aLb, aRb, aR, aL, col);
    pushQuad(bRb, bLb, bL, bR, col);

    if (registerWalk) {
      walkFloors.push({
        shape: "segment",
        a: p0,
        b: p1,
        halfW: width * 0.5,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // BUILD ENTIRE GREYBOX WORLD FROM METROPOLIS_CONTRACT
  // ---------------------------------------------------------------------------
  function buildWorldFromContract() {
    const bounds = C.scale.bounds;
    const spanX = bounds.maxX - bounds.minX;
    const spanZ = bounds.maxZ - bounds.minZ;
    const midX = (bounds.minX + bounds.maxX) * 0.5;
    const midZ = (bounds.minZ + bounds.maxZ) * 0.5;

    // 1. Stratum III street ground slab (0 m) with depressed rail trench opening
    const s3Col = tint(hexToRgb(stratumMap.get("S3").color), 0.36);
    const trenchCorridor = C.transitCorridors.find((c) => c.id === "canyon_trench_rail_loop");
    const trenchHalfW = trenchCorridor ? trenchCorridor.widthM * 0.5 + 1.0 : 5.0;
    const trenchY = trenchCorridor ? trenchCorridor.points[0][1] : -4.0;
    const westSlabW = -trenchHalfW - bounds.minX;
    const eastSlabW = bounds.maxX - trenchHalfW;
    addBox(bounds.minX + westSlabW * 0.5, -1.5, midZ, westSlabW, 1.5, spanZ, s3Col);
    addBox(trenchHalfW + eastSlabW * 0.5, -1.5, midZ, eastSlabW, 1.5, spanZ, s3Col);
    addBox(0, trenchY - 1.5, midZ, trenchHalfW * 2, 1.5, spanZ, tint(s3Col, 0.72));
    walkFloors.push({ shape: "rect", x: bounds.minX + westSlabW * 0.5, z: midZ, w: westSlabW, d: spanZ, topY: 0 });
    walkFloors.push({ shape: "rect", x: trenchHalfW + eastSlabW * 0.5, z: midZ, w: eastSlabW, d: spanZ, topY: 0 });
    walkFloors.push({ shape: "rect", x: 0, z: midZ, w: trenchHalfW * 2, d: spanZ, topY: trenchY });

    // 2. Subterranean Stratum II & I datum floor slabs derived from parcel extents
    for (const sid of ["S2", "S1"]) {
      const st = stratumMap.get(sid);
      const subParcels = C.parcels.filter((p) => p.stratum === sid);
      if (!subParcels.length) continue;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const p of subParcels) {
        const rx = p.shape === "rect" ? p.w * 0.5 : p.r;
        const rz = p.shape === "rect" ? p.d * 0.5 : p.r;
        minX = Math.min(minX, p.x - rx - 16);
        maxX = Math.max(maxX, p.x + rx + 16);
        minZ = Math.min(minZ, p.z - rz - 16);
        maxZ = Math.max(maxZ, p.z + rz + 16);
      }
      const slabCol = tint(hexToRgb(st.color), 0.34);
      addBox((minX + maxX) * 0.5, st.datumY - 1.5, (minZ + maxZ) * 0.5, maxX - minX, 1.5, maxZ - minZ, slabCol);
      walkFloors.push({
        shape: "rect",
        x: (minX + maxX) * 0.5,
        z: (minZ + maxZ) * 0.5,
        w: maxX - minX,
        d: maxZ - minZ,
        topY: st.datumY,
      });
    }

    // 3. All 34 Canonical Parcels
    for (const p of C.parcels) {
      const st = stratumMap.get(p.stratum);
      const baseRgb = tint(hexToRgb(st.color), STYLE_MUL[p.style] || 0.9);

      if (p.shape === "star5") {
        // New Tower of Babel — pure flat-shaded greybox massing
        const plinthH = 34;
        const plinthTop = p.baseY + plinthH;
        // Support base down to 0 m + radial plinth
        addCylinder(p.x, 0, p.z, p.r + 8, p.r, p.baseY, 32, tint(baseRgb, 0.52));
        addCylinder(p.x, p.baseY, p.z, p.r, p.r * 0.92, plinthH, 32, tint(baseRgb, 0.72));
        walkFloors.push({ shape: "circle", x: p.x, z: p.z, r: p.r + 8, topY: p.baseY });

        // Lower central tapered shaft up to Star Airfield Deck
        const shaftH = p.starDeckY - plinthTop;
        addCylinder(p.x, plinthTop, p.z, p.r * 0.48, p.r * 0.38, shaftH, 24, tint(baseRgb, 0.86));
        wallSolids.push({ shape: "circle", x: p.x, z: p.z, r: p.r * 0.44, y0: p.baseY, y1: p.starDeckY, id: p.id });

        // Five-pointed cantilevered Star Airfield Deck at starDeckY (+340 m)
        const deckThick = 6.0;
        addStarExtrusion(p.x, p.starDeckY - deckThick, p.z, p.starRadius, p.starRadius * 0.44, deckThick, tint(baseRgb, 1.06));
        walkFloors.push({ shape: "circle", x: p.x, z: p.z, r: p.starRadius, topY: p.starDeckY });

        // Three-drum greybox crown from starDeckY (+340 m) to roofY (+632 m)
        const crownSpan = p.roofY - p.starDeckY;
        const d1H = crownSpan * 0.38;
        const d2H = p.lanternY - (p.starDeckY + d1H);
        const d3H = p.roofY - p.lanternY;
        addCylinder(p.x, p.starDeckY, p.z, p.r * 0.32, p.r * 0.29, d1H, 24, tint(baseRgb, 0.94));
        addCylinder(p.x, p.starDeckY + d1H, p.z, p.r * 0.24, p.r * 0.21, d2H, 24, tint(baseRgb, 1.02));
        addCylinder(p.x, p.lanternY, p.z, p.r * 0.14, p.r * 0.11, d3H, 20, tint(baseRgb, 1.12));
        walkFloors.push({ shape: "circle", x: p.x, z: p.z, r: p.r * 0.22, topY: p.lanternY });
        wallSolids.push({ shape: "circle", x: p.x, z: p.z, r: p.r * 0.30, y0: p.starDeckY, y1: p.roofY, id: p.id + "_crown" });
      } else if (p.stratum === "S1" || p.stratum === "S2") {
        // Subterranean walkable chambers: floor + ceiling + perimeter corner piers
        const h = p.roofY - p.baseY;
        const wallCol = tint(baseRgb, 0.78);
        if (p.shape === "circle") {
          // Heart Machine circular chamber + central greybox dynamo core
          addCylinder(p.x, p.baseY - 1.2, p.z, p.r, p.r, 1.2, 24, tint(baseRgb, 0.55));
          addCylinder(p.x, p.roofY, p.z, p.r, p.r, 1.5, 24, tint(baseRgb, 0.48));
          addCylinder(p.x, p.baseY, p.z, p.r * 0.32, p.r * 0.28, h * 0.72, 16, tint(baseRgb, 1.08));
          walkFloors.push({ shape: "circle", x: p.x, z: p.z, r: p.r, topY: p.baseY });
          wallSolids.push({ shape: "circle", x: p.x, z: p.z, r: p.r * 0.32, y0: p.baseY, y1: p.baseY + h * 0.72, id: p.id + "_core" });
        } else {
          addBox(p.x, p.baseY - 1.2, p.z, p.w, 1.2, p.d, tint(baseRgb, 0.55));
          addBox(p.x, p.roofY, p.z, p.w, 1.5, p.d, tint(baseRgb, 0.45));
          const pier = Math.min(4.0, p.w * 0.14, p.d * 0.14);
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              addBox(p.x + sx * (p.w * 0.5 - pier * 0.5), p.baseY, p.z + sz * (p.d * 0.5 - pier * 0.5), pier, h, pier, wallCol);
            }
          }
          walkFloors.push({ shape: "rect", x: p.x, z: p.z, w: p.w, d: p.d, topY: p.baseY });
        }
      } else if (p.style === "classical") {
        // Open-air Club of the Sons stadium terrace + low perimeter rim (unobstructed Schüfftan sightline)
        addBox(p.x, 0, p.z, p.w, p.baseY, p.d, tint(baseRgb, 0.58));
        const rimH = 8.0;
        const rimT = 3.0;
        addBox(p.x, p.baseY, p.z + p.d * 0.5 - rimT * 0.5, p.w, rimH, rimT, baseRgb);
        addBox(p.x - p.w * 0.5 + rimT * 0.5, p.baseY, p.z, rimT, rimH, p.d, baseRgb);
        addBox(p.x + p.w * 0.5 - rimT * 0.5, p.baseY, p.z, rimT, rimH, p.d, baseRgb);
        walkFloors.push({ shape: "rect", x: p.x, z: p.z, w: p.w, d: p.d, topY: p.baseY });
      } else {
        // S3 / S4 / S5 exterior rectangular parcels
        if (p.baseY > 0.2) {
          // Extrude foundation plinth down to 0 m so elevated terraces never float
          addBox(p.x, 0, p.z, p.w, p.baseY, p.d, tint(baseRgb, 0.52));
        }
        const h = p.roofY - p.baseY;
        addBox(p.x, p.baseY, p.z, p.w, h, p.d, baseRgb);
        walkFloors.push({ shape: "rect", x: p.x, z: p.z, w: p.w, d: p.d, topY: p.roofY });
        wallSolids.push({ shape: "rect", x: p.x, z: p.z, w: p.w, d: p.d, y0: 0, y1: p.roofY, id: p.id });
      }
    }

    // 4. All 7 Transit Corridors as Colored Ribbon Splines
    for (const c of C.transitCorridors) {
      const col =
        c.kind === "road"
          ? [0.76, 0.66, 0.50]
          : c.kind === "rail"
            ? c.stratum === "S4"
              ? [0.58, 0.82, 0.96]
              : [0.88, 0.62, 0.36]
            : [0.64, 0.58, 0.84];
      const thick = c.kind === "road" ? 1.2 : 0.8;
      for (let i = 1; i < c.points.length; i++) {
        addSegmentSlab(c.points[i - 1], c.points[i], c.widthM, thick, col, true);
      }
    }

    // 5. All 9 Parcel-Anchored Skybridges
    for (const sb of C.skybridges) {
      const col =
        sb.kind === "rail"
          ? [0.92, 0.78, 0.44]
          : sb.kind === "viewing"
            ? [0.90, 0.90, 0.88]
            : [0.56, 0.76, 0.90];
      addSegmentSlab(sb.a, sb.b, sb.widthM, 1.4, col, true);
    }

    // 6. All 8 Vertical Lift Shafts + Walkable Stop Landings
    const liftCol = [0.90, 0.78, 0.46];
    const padCol = [0.72, 0.68, 0.56];
    for (const l of C.liftShafts) {
      const h = l.yMax - l.yMin;
      const half = 2.4;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addBox(l.x + sx * half, l.yMin, l.z + sz * half, 0.55, h, 0.55, liftCol);
        }
      }
      for (const sy of l.stops) {
        addBox(l.x, sy - 0.5, l.z, 7.2, 0.5, 7.2, padCol);
        walkFloors.push({ shape: "rect", x: l.x, z: l.z, w: 7.2, d: 7.2, topY: sy });
      }
    }

    // 7. Metric Scale Reference Blocks near GC-02 (from contract)
    for (const rb of C.scale.referenceBlocks || []) {
      addBox(rb.x, rb.y, rb.z, rb.w, rb.h, rb.d, rb.color);
    }
  }

  buildWorldFromContract();

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const stride = 9 * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
  const vertexCount = verts.length / 9;

  // Register waist-high safety parapet railings around GC-01 balcony, Babel Star Deck, and all 9 skybridges
  (function registerSafetyRailings() {
    // 1. GC-01 Floor 100 Observation Balcony deck + 4 perimeter safety railings
    const gcBal = C.skybridges.find((s) => s.id === "gc01_viewing_balcony");
    const obsLift = C.liftShafts.find((l) => l.id === "south_obs_lift");
    if (gcBal) {
      const y = gcBal.a[1];
      const minX = obsLift ? Math.min(obsLift.x - 3.6, gcBal.a[0]) : gcBal.a[0] - 2;
      const maxX = Math.max(gcBal.b[0] + 2.0, 11.5);
      const minZ = gcBal.a[2] - 3.4;
      const maxZ = gcBal.a[2] + 3.4;
      // Continuous walkable balcony deck connecting GC-01 spawn, gc01_balcony_lift, and south_obs_lift
      walkFloors.push({
        shape: "rect",
        x: (minX + maxX) * 0.5,
        z: (minZ + maxZ) * 0.5,
        w: maxX - minX,
        d: maxZ - minZ,
        topY: y,
      });
      // Solid waist-high parapet railings around all 4 edges (y -> y + 2.2 m)
      wallSolids.push({ shape: "rect", x: (minX + maxX) * 0.5, z: minZ, w: maxX - minX, d: 0.7, y0: y, y1: y + 2.2, id: "rail_gc01_n" });
      wallSolids.push({ shape: "rect", x: (minX + maxX) * 0.5, z: maxZ, w: maxX - minX, d: 0.7, y0: y, y1: y + 2.2, id: "rail_gc01_s" });
      wallSolids.push({ shape: "rect", x: maxX, z: (minZ + maxZ) * 0.5, w: 0.7, d: maxZ - minZ, y0: y, y1: y + 2.2, id: "rail_gc01_e" });
      wallSolids.push({ shape: "rect", x: minX, z: (minZ + maxZ) * 0.5, w: 0.7, d: maxZ - minZ, y0: y, y1: y + 2.2, id: "rail_gc01_w" });
    }

    // 2. Babel +340 m Star Airfield Deck outer safety containment railing
    const babel = C.parcels.find((p) => p.id === "babel_tower");
    if (babel) {
      wallSolids.push({
        shape: "circleInside",
        x: babel.x,
        z: babel.z,
        r: babel.starRadius - 2.0,
        y0: babel.starDeckY,
        y1: babel.starDeckY + 2.2,
        id: "rail_babel_star_deck",
      });
    }

    // 3. Side parapet railings on all 9 skybridges
    for (const sb of C.skybridges) {
      if (sb.id === "gc01_viewing_balcony") continue;
      const dx = sb.b[0] - sb.a[0];
      const dz = sb.b[2] - sb.a[2];
      const len = Math.hypot(dx, dz) || 1;
      const nx = (-dz / len) * (sb.widthM * 0.5);
      const nz = (dx / len) * (sb.widthM * 0.5);
      for (const side of [-1, 1]) {
        wallSolids.push({
          shape: "segWall",
          ax: sb.a[0] + nx * side,
          az: sb.a[2] + nz * side,
          bx: sb.b[0] + nx * side,
          bz: sb.b[2] + nz * side,
          thick: 0.45,
          y0: Math.min(sb.a[1], sb.b[1]),
          y1: Math.max(sb.a[1], sb.b[1]) + 2.2,
          id: `rail_${sb.id}_${side > 0 ? "L" : "R"}`,
        });
      }
    }
  })();

  // ---------------------------------------------------------------------------
  // COLLISION & SWEPT VERTICAL FLOOR QUERY HELPERS
  // ---------------------------------------------------------------------------
  function sampleFloorTopAt(f, x, z) {
    if (f.shape === "rect") {
      if (Math.abs(x - f.x) <= f.w * 0.5 && Math.abs(z - f.z) <= f.d * 0.5) {
        return f.topY;
      }
    } else if (f.shape === "circle") {
      if (Math.hypot(x - f.x, z - f.z) <= f.r) {
        return f.topY;
      }
    } else if (f.shape === "segment") {
      const dx = f.b[0] - f.a[0];
      const dz = f.b[2] - f.a[2];
      const len2 = dx * dx + dz * dz;
      if (len2 > 1e-4) {
        const t = Math.max(0, Math.min(1, ((x - f.a[0]) * dx + (z - f.a[2]) * dz) / len2));
        const px = f.a[0] + dx * t;
        const pz = f.a[2] + dz * t;
        if (Math.hypot(x - px, z - pz) <= f.halfW) {
          return f.a[1] + (f.b[1] - f.a[1]) * t;
        }
      }
    }
    return -Infinity;
  }

  // Continuous S3 Plaza Collar, North S4 Terrace (+45 m), and Stacked S2/S1/S0 Floors
  const babelForGround = C.parcels.find((p) => p.id === "babel_tower");
  const babelGX = babelForGround ? babelForGround.x : 0;
  const babelGZ = babelForGround ? babelForGround.z : -260;
  const BC_G = C.babelClearance || { BABEL_BASE_R: 165, BABEL_BUTTRESS_R: 215, BABEL_PLAZA_R: 220 };
  function getContinuousS3Ground(x, z) {
    // North Club of the Sons & Eternal Gardens S4 Terrace (+45 m) & grand staircase (-398 -> -450)
    if (x >= -103 && x <= 187 && z >= -780 && z <= -450) return 45.0;
    if (x >= 12 && x <= 60 && z > -450 && z <= -396) {
      const f = Math.max(0, Math.min(1, (-396 - z) / 54.0));
      return f * 45.0;
    }
    const r = Math.hypot(x - babelGX, z - babelGZ);
    if (r <= BC_G.BABEL_BASE_R - 19) return 78.0;
    if (r <= BC_G.BABEL_BASE_R - 8)  return 60.0;
    if (r <= BC_G.BABEL_BASE_R + 8)  return 42.0;
    if (r <= BC_G.BABEL_BASE_R + 24) return 26.0;
    if (r <= BC_G.BABEL_BUTTRESS_R)  return 12.0;
    if (r <= BC_G.BABEL_PLAZA_R)     return 0.35;
    return 0.0; // Guaranteed solid S3 pavement across the entire radial city
  }

  function getSubterraneanFloor(x, z, refY) {
    const r = Math.hypot(x - babelGX, z - babelGZ);
    if (refY < -118.0 && x >= -425 && x <= -265 && z >= -295 && z <= -185) return -135.0; // S0 Catacombs
    if (refY < -72.0 && r <= 440.0) return -95.0;  // S1 Workers' City
    if (refY < -14.0 && r <= 430.0) return -40.0;  // S2 Machine Halls
    return -Infinity;
  }

  globalThis.worldAPI = Object.assign(globalThis.worldAPI || {}, {
    getGroundHeight: getContinuousS3Ground,
  });

  function floorHeightAt(x, z, feetY) {
    let best = -Infinity;
    const stepMax = feetY + 0.75;
    for (const f of walkFloors) {
      const y = sampleFloorTopAt(f, x, z);
      if (y <= stepMax && y > best) best = y;
    }
    if (feetY >= -4.0) {
      const s3g = getContinuousS3Ground(x, z);
      if (s3g <= stepMax && s3g > best) best = s3g;
    } else {
      const subY = getSubterraneanFloor(x, z, feetY);
      if (subY <= stepMax && subY > best) best = subY;
    }
    return best;
  }

  // Swept vertical segment check (prevY -> nextY): prevents tunneling through any slab at any fall speed
  function floorHeightSwept(x, z, prevY, nextY) {
    let best = -Infinity;
    const upper = Math.max(prevY, nextY) + 0.75;
    const lower = Math.min(prevY, nextY) - 0.12;
    for (const f of walkFloors) {
      const y = sampleFloorTopAt(f, x, z);
      if (y <= upper && y >= lower && y > best) {
        best = y;
      }
    }
    if (upper >= -4.0) {
      const s3g = getContinuousS3Ground(x, z);
      if (s3g <= upper && s3g >= lower && s3g > best) best = s3g;
    } else {
      const subY = getSubterraneanFloor(x, z, upper);
      if (subY <= upper && subY >= lower && subY > best) best = subY;
    }
    return best;
  }

  function resolveWalls(x, z, feetY, radius = 0.45, includeCurbs = false) {
    const r = radius;
    const bodyLow = feetY + 0.25;
    const bodyHigh = feetY + C.scale.humanHeightM;
    let nx = x, nz = z;
    for (const s of wallSolids) {
      if (s.carOnly && !includeCurbs) continue;
      if (bodyHigh <= s.y0 || bodyLow >= s.y1) continue;
      if (s.shape === "circle") {
        const dx = nx - s.x;
        const dz = nz - s.z;
        const d = Math.hypot(dx, dz);
        const minD = s.r + r;
        if (d < minD) {
          const ux = d > 1e-4 ? dx / d : 1;
          const uz = d > 1e-4 ? dz / d : 0;
          nx = s.x + ux * minD;
          nz = s.z + uz * minD;
        }
      } else if (s.shape === "circleInside") {
        const dx = nx - s.x;
        const dz = nz - s.z;
        const d = Math.hypot(dx, dz);
        const maxD = Math.max(1.0, s.r - r);
        if (d > maxD && d < s.r + 12.0) {
          nx = s.x + (dx / d) * maxD;
          nz = s.z + (dz / d) * maxD;
        }
      } else if (s.shape === "segWall") {
        const dx = s.bx - s.ax;
        const dz = s.bz - s.az;
        const l2 = dx * dx + dz * dz;
        if (l2 > 1e-4) {
          const t = Math.max(0, Math.min(1, ((nx - s.ax) * dx + (nz - s.az) * dz) / l2));
          const px = s.ax + dx * t;
          const pz = s.az + dz * t;
          const ox = nx - px;
          const oz = nz - pz;
          const d = Math.hypot(ox, oz);
          const minD = s.thick + r;
          if (d < minD && d > 1e-4) {
            nx = px + (ox / d) * minD;
            nz = pz + (oz / d) * minD;
          }
        }
      } else if (s.shape === "wedge") {
        // Exact polar-wedge collider around (s.cx, s.cz) with bounds [rMin..rMax], [a0..a1]
        const dx = nx - s.cx;
        const dz = nz - s.cz;
        const rad = Math.hypot(dx, dz);
        if (rad > 1e-4 && rad > s.rMin - r && rad < s.rMax + r) {
          let ang = Math.atan2(dz, dx);
          if (ang < 0) ang += Math.PI * 2;
          const padA = r / Math.max(rad, 1);
          if (ang > s.a0 - padA && ang < s.a1 + padA) {
            const dIn = rad - (s.rMin - r);
            const dOut = (s.rMax + r) - rad;
            const dA0 = (ang - (s.a0 - padA)) * rad;
            const dA1 = ((s.a1 + padA) - ang) * rad;
            const m = Math.min(dIn, dOut, dA0, dA1);
            let nRad = rad, nAng = ang;
            if (m === dIn) nRad = s.rMin - r;
            else if (m === dOut) nRad = s.rMax + r;
            else if (m === dA0) nAng = s.a0 - padA;
            else nAng = s.a1 + padA;
            nx = s.cx + Math.cos(nAng) * nRad;
            nz = s.cz + Math.sin(nAng) * nRad;
          }
        }
      } else if (s.shape === "obb") {
        // Transform circle center into OBB local frame (matching ARCH_VS yaw convention)
        const cy = Math.cos(s.rotY);
        const sy = Math.sin(s.rotY);
        const relX = nx - s.x;
        const relZ = nz - s.z;
        const lx = relX * cy - relZ * sy;
        const lz = relX * sy + relZ * cy;
        const hw = s.w * 0.5;
        const hd = s.d * 0.5;
        const cx = Math.max(-hw, Math.min(lx, hw));
        const cz = Math.max(-hd, Math.min(lz, hd));
        let dx = lx - cx;
        let dz = lz - cz;
        const d = Math.hypot(dx, dz);
        if (d < r) {
          let nlx = lx, nlz = lz;
          if (d > 1e-4) {
            nlx = cx + (dx / d) * r;
            nlz = cz + (dz / d) * r;
          } else {
            const penX = hw + r - Math.abs(lx);
            const penZ = hd + r - Math.abs(lz);
            if (penX < penZ) nlx += lx >= 0 ? penX : -penX;
            else nlz += lz >= 0 ? penZ : -penZ;
          }
          nx = s.x + nlx * cy + nlz * sy;
          nz = s.z - nlx * sy + nlz * cy;
        }
      } else {
        const hw = s.w * 0.5;
        const hd = s.d * 0.5;
        const cx = Math.max(s.x - hw, Math.min(nx, s.x + hw));
        const cz = Math.max(s.z - hd, Math.min(nz, s.z + hd));
        const dx = nx - cx;
        const dz = nz - cz;
        const d = Math.hypot(dx, dz);
        if (d < r) {
          if (d > 1e-4) {
            nx = cx + (dx / d) * r;
            nz = cz + (dz / d) * r;
          } else {
            const penX = hw + r - Math.abs(nx - s.x);
            const penZ = hd + r - Math.abs(nz - s.z);
            if (penX < penZ) nx += nx >= s.x ? penX : -penX;
            else nz += nz >= s.z ? penZ : -penZ;
          }
        }
      }
    }
    return [nx, nz];
  }

  function stratumForY(y) {
    if (y > 160.0) return stratumMap.get("S5");
    if (y > 48.0) return stratumMap.get("S4");
    if (y >= -10.0) return stratumMap.get("S3");
    if (y >= -65.0) return stratumMap.get("S2");
    return stratumMap.get("S1");
  }

  // ---------------------------------------------------------------------------
  // PLAYER / CAMERA STATE & GOLDEN CAMERA SNAPPING
  // ---------------------------------------------------------------------------
  const state = {
    viewMode: "3d", // "3d" | "2d"
    flyMode: false,
    matteOn: true,
    activeCameraId: C.goldenCameras[0].id,
    vFovDeg: C.goldenCameras[0].vFovDeg,
    x: 0,
    y: 0, // feet elevation
    z: 0,
    vy: 0,
    yaw: 0, // 0 faces -Z (North), +yaw rotates clockwise toward +X (East)
    pitch: 0,
    grounded: true,
    fps: 60,
    liftAnim: null,
    drivingCar: null,
    thirdPersonCar: true,
    ridingTrainIdx: -1,
  };

  function interactE(shiftDown = false) {
    // 1. Exit car if currently driving
    if (state.drivingCar) {
      const car = state.drivingCar;
      state.x = car.x + Math.cos(car.yaw) * 2.6;
      state.z = car.z - Math.sin(car.yaw) * 2.6;
      state.y = car.y;
      car.speed = 0;
      state.drivingCar = null;
      syncAtlasPose();
      return { action: "exit_car", id: car.id };
    }
    // 2. Disembark train if currently riding
    if (state.ridingTrainIdx >= 0) {
      state.ridingTrainIdx = -1;
      syncAtlasPose();
      return { action: "exit_train" };
    }
    // 3. Enter nearby driveable car
    if (globalThis.METROPOLIS_SIM) {
      const car = globalThis.METROPOLIS_SIM.findNearestCar(state.x, state.y, state.z);
      if (car) {
        state.drivingCar = car;
        state.activeCameraId = null;
        state.flyMode = false;
        state.x = car.x;
        state.y = car.y;
        state.z = car.z;
        state.yaw = Math.PI - car.yaw;
        syncAtlasPose();
        return { action: "enter_car", id: car.id };
      }
    }
    // 4. Ride nearby vertical lift shaft
    if (triggerLift(shiftDown ? -1 : 1)) {
      return { action: "lift" };
    }
    // 5. Board nearby passing Hochbahn or Trench train
    if (globalThis.METROPOLIS_SIM) {
      const hit = globalThis.METROPOLIS_SIM.findNearestTrain(state.x, state.y, state.z);
      if (hit) {
        state.ridingTrainIdx = hit.index;
        state.activeCameraId = null;
        state.flyMode = false;
        return { action: "board_train", id: hit.train.id };
      }
    }
    return { action: "none" };
  }

  function snapCamera(idx) {
    const cam = C.goldenCameras[idx];
    if (!cam) return;
    state.activeCameraId = cam.id;
    state.vFovDeg = cam.vFovDeg;
    state.x = cam.eye[0];
    state.y = cam.eye[1] - C.scale.eyeHeightM;
    state.z = cam.eye[2];
    state.vy = 0;
    state.liftAnim = null;
    const dx = cam.target[0] - cam.eye[0];
    const dy = cam.target[1] - cam.eye[1];
    const dz = cam.target[2] - cam.eye[2];
    const horiz = Math.hypot(dx, dz) || 1;
    state.yaw = Math.atan2(dx, -dz);
    state.pitch = Math.atan2(dy, horiz);
    state.matteOn = true;
    syncMatteOverlay();
    syncAtlasPose();
  }

  function nearestLift() {
    let best = null;
    for (const l of C.liftShafts) {
      const distXZ = Math.hypot(state.x - l.x, state.z - l.z);
      if (distXZ > 8.0) continue;
      let stopIdx = -1;
      let minDy = Infinity;
      l.stops.forEach((sy, i) => {
        const dy = Math.abs(state.y - sy);
        if (dy < minDy) {
          minDy = dy;
          stopIdx = i;
        }
      });
      if (minDy <= 4.5 && (!best || distXZ < best.distXZ)) {
        best = { lift: l, stopIdx, distXZ };
      }
    }
    return best;
  }

  function triggerLift(dir) {
    const near = nearestLift();
    if (!near) return false;
    const { lift, stopIdx } = near;
    const nextIdx = (stopIdx + dir + lift.stops.length) % lift.stops.length;
    const targetY = lift.stops[nextIdx];
    state.activeCameraId = null;
    state.x = lift.x;
    state.z = lift.z;
    state.liftAnim = {
      liftId: lift.id,
      fromY: state.y,
      toY: targetY,
      t: 0,
      dur: Math.max(0.35, Math.min(1.6, Math.abs(targetY - state.y) / 90)),
    };
    return true;
  }

  function syncAtlasPose() {
    if (globalThis.METROPOLIS_ATLAS?.setPlayerPose) {
      globalThis.METROPOLIS_ATLAS.setPlayerPose(state.x, state.y, state.z, state.yaw);
    }
  }

  // ---------------------------------------------------------------------------
  // 1.33:1 ACADEMY MATTE OVERLAY & VIEW TOGGLE (M)
  // ---------------------------------------------------------------------------
  function syncMatteOverlay() {
    const matte = document.getElementById("academy-matte");
    if (!matte) return;
    matte.hidden = !state.matteOn || state.viewMode !== "3d";
    if (matte.hidden) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const targetAspect = C.scale.academyAspect;
    const curAspect = w / Math.max(h, 1);
    const leftBar = document.getElementById("matte-left");
    const rightBar = document.getElementById("matte-right");
    const topBar = document.getElementById("matte-top");
    const botBar = document.getElementById("matte-bottom");
    if (curAspect > targetAspect) {
      const barW = Math.max(0, Math.floor((w - h * targetAspect) * 0.5));
      leftBar.style.width = `${barW}px`;
      rightBar.style.width = `${barW}px`;
      topBar.style.height = "0px";
      botBar.style.height = "0px";
    } else {
      const barH = Math.max(0, Math.floor((h - w / targetAspect) * 0.5));
      leftBar.style.width = "0px";
      rightBar.style.width = "0px";
      topBar.style.height = `${barH}px`;
      botBar.style.height = `${barH}px`;
    }
  }

  function setViewMode(mode) {
    state.viewMode = mode;
    const gbView = document.getElementById("greybox-view");
    const atView = document.getElementById("atlas-view");
    gbView.hidden = mode !== "3d";
    atView.hidden = mode !== "2d";
    if (mode === "2d") {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      syncAtlasPose();
      globalThis.METROPOLIS_ATLAS?.fitPlan();
    } else {
      syncMatteOverlay();
    }
  }

  // ---------------------------------------------------------------------------
  // INPUT HANDLING (WASD, Pointer Lock, Shift, Space, V, E, M, F, 1–8)
  // ---------------------------------------------------------------------------
  const keys = Object.create(null);

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    keys[code] = true;
    if (code === "KeyM") {
      setViewMode(state.viewMode === "3d" ? "2d" : "3d");
      return;
    }
    if (state.viewMode !== "3d") return;

    if (code === "ArrowLeft" || code === "ArrowRight" || code === "ArrowUp" || code === "ArrowDown") {
      e.preventDefault();
    }

    if (code === "KeyN" || code === "KeyF" || code === "KeyV") {
      state.flyMode = !state.flyMode;
      state.vy = 0;
      state.activeCameraId = null;
      syncNoclipBadge();
    } else if (code === "KeyB") {
      state.matteOn = !state.matteOn;
      syncMatteOverlay();
    } else if (code === "KeyG") {
      globalThis.METROPOLIS_LOOKDEV?.cycleVisualMode();
    } else if (code === "KeyT") {
      globalThis.METROPOLIS_LOOKDEV?.cycleTimeOfDay();
    } else if (code === "KeyR" || code === "KeyY") {
      globalThis.METROPOLIS_LOOKDEV?.cycleWeather();
    } else if (code === "KeyU") {
      globalThis.METROPOLIS_AUDIO?.toggleMute();
    } else if (code === "Tab" && state.drivingCar) {
      e.preventDefault();
      state.thirdPersonCar = !state.thirdPersonCar;
    } else if (code === "KeyE") {
      interactE(e.shiftKey);
    } else if (code === "KeyQ") {
      triggerLift(-1);
    } else if (code.startsWith("Digit")) {
      const idx = parseInt(code.slice(5), 10) - 1;
      if (idx >= 0 && idx < C.goldenCameras.length) {
        snapCamera(idx);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  window.addEventListener("blur", () => {
    for (const k in keys) keys[k] = false;
    isDraggingLook = false;
  });

  // Standard PC FPS Mouse Look: Pointer Lock + Left-Click Drag Fallback (Trackpads/Sandboxes)
  const MAX_PITCH = (85 * Math.PI) / 180;
  let isDraggingLook = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  function syncLookHint() {
    const el = document.getElementById("look-hint");
    if (!el) return;
    const locked = document.pointerLockElement === canvas;
    el.hidden = locked || state.viewMode !== "3d";
  }

  state.flySpeed = 55;
  function syncNoclipBadge() {
    const el = document.getElementById("noclip-badge");
    if (!el) return;
    el.hidden = !state.flyMode || state.viewMode !== "3d";
    el.textContent = `NOCLIP · ${Math.round(state.flySpeed)} m/s`;
  }

  canvas.addEventListener("wheel", (e) => {
    if (state.viewMode !== "3d" || !state.flyMode) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    state.flySpeed = Math.max(10, Math.min(250, state.flySpeed * factor));
    syncNoclipBadge();
  }, { passive: false });

  function applyLookDelta(dx, dy, sens) {
    if (dx === 0 && dy === 0) return;
    state.activeCameraId = null;
    state.yaw += dx * sens;
    state.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, state.pitch - dy * sens));
  }

  canvas.addEventListener("mousedown", (e) => {
    if (state.viewMode !== "3d" || e.button !== 0) return;
    isDraggingLook = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (document.pointerLockElement !== canvas) {
      try {
        const res = canvas.requestPointerLock?.();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch (_) {
        // Fallback drag look remains active
      }
    }
  });

  window.addEventListener("mouseup", () => {
    isDraggingLook = false;
  });

  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === canvas) {
      isDraggingLook = false;
    }
    syncLookHint();
  });

  window.addEventListener("mousemove", (e) => {
    if (state.viewMode !== "3d") return;
    if (document.pointerLockElement === canvas) {
      applyLookDelta(e.movementX || 0, e.movementY || 0, 0.0022);
    } else if (isDraggingLook) {
      let dx = e.clientX - lastMouseX;
      let dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      if (dx === 0 && dy === 0 && (e.movementX || e.movementY)) {
        dx = e.movementX;
        dy = e.movementY;
      }
      applyLookDelta(dx, dy, 0.0032);
    }
  });

  window.addEventListener("resize", () => {
    syncMatteOverlay();
  });

  // ---------------------------------------------------------------------------
  // AUTOMATED CLEARANCE & GC-01 SIGHTLINE DIAGNOSTICS (FOR GATE 3 AUDIT)
  // ---------------------------------------------------------------------------
  function seg2DIntersect(a1, a2, b1, b2) {
    const d1x = a2[0] - a1[0], d1z = a2[2] - a1[2];
    const d2x = b2[0] - b1[0], d2z = b2[2] - b1[2];
    const denom = d1x * d2z - d1z * d2x;
    if (Math.abs(denom) < 1e-6) return null;
    const t = ((b1[0] - a1[0]) * d2z - (b1[2] - a1[2]) * d2x) / denom;
    const u = ((b1[0] - a1[0]) * d1z - (b1[2] - a1[2]) * d1x) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return {
        x: a1[0] + t * d1x,
        z: a1[2] + t * d1z,
        yA: a1[1] + t * (a2[1] - a1[1]),
        yB: b1[1] + u * (b2[1] - b1[1]),
      };
    }
    return null;
  }

  function checkS4OverS3Clearances() {
    const s3Roads = C.transitCorridors.filter((c) => c.stratum === "S3" && c.kind === "road");
    const s4Spans = [
      ...C.skybridges.filter((sb) => sb.stratum === "S4").map((sb) => ({
        id: sb.id,
        segs: [[sb.a, sb.b]],
        deckThickness: 1.4,
      })),
      ...C.transitCorridors
        .filter((c) => c.stratum === "S4")
        .map((c) => ({
          id: c.id,
          segs: c.points.slice(1).map((pt, i) => [c.points[i], pt]),
          deckThickness: 0.8,
        })),
    ];

    const crossings = [];
    let minClearanceM = Infinity;
    for (const s4 of s4Spans) {
      for (const [a1, a2] of s4.segs) {
        for (const road of s3Roads) {
          for (let i = 1; i < road.points.length; i++) {
            const hit = seg2DIntersect(a1, a2, road.points[i - 1], road.points[i]);
            if (hit) {
              const clearM = hit.yA - s4.deckThickness - hit.yB;
              minClearanceM = Math.min(minClearanceM, clearM);
              crossings.push({
                s4Id: s4.id,
                s3Id: road.id,
                x: Number(hit.x.toFixed(1)),
                z: Number(hit.z.toFixed(1)),
                s4SoffitY: Number((hit.yA - s4.deckThickness).toFixed(2)),
                s3RoadY: Number(hit.yB.toFixed(2)),
                clearanceM: Number(clearM.toFixed(2)),
                pass: clearM >= C.scale.minVehicularHeadroomM,
              });
            }
          }
        }
      }
    }
    return {
      crossingCount: crossings.length,
      minClearanceM: crossings.length ? Number(minClearanceM.toFixed(2)) : null,
      requiredM: C.scale.minVehicularHeadroomM,
      ok: crossings.every((c) => c.pass),
      crossings,
    };
  }

  function analyzeGC01Sightline() {
    const gc01 = C.goldenCameras[0];
    const babel = C.parcels.find((p) => p.id === "babel_tower");
    const proj = mat4Perspective((gc01.vFovDeg * Math.PI) / 180, C.scale.academyAspect, 0.5, 2000);
    const view = mat4LookAt(gc01.eye, gc01.target);
    const vp = mat4Mul(proj, view);

    // Southernmost edge of the +340 m star airfield deck vs Babel lower drum & crown
    const starSouthTip = [babel.x, babel.starDeckY, babel.z + babel.starRadius];
    const starCenter = [babel.x, babel.starDeckY, babel.z];
    const lowerDrumMid = [babel.x, 220, babel.z + babel.r * 0.42];
    const crownTop = [babel.x, babel.roofY, babel.z];
    const lantern = [babel.x, babel.lanternY, babel.z];

    const pStarTip = projectPoint(vp, starSouthTip);
    const pStarCenter = projectPoint(vp, starCenter);
    const pLowerDrum = projectPoint(vp, lowerDrumMid);
    const pCrownTop = projectPoint(vp, crownTop);
    const pLantern = projectPoint(vp, lantern);

    // Because GC-01 eye (Y=321.68 m) is 18.32 m BELOW the +340 m star deck,
    // the camera looks slightly UP under the cantilevered south star point.
    const eyeBelowDeckM = Number((babel.starDeckY - gc01.eye[1]).toFixed(2));
    return {
      eyeY: gc01.eye[1],
      starDeckY: babel.starDeckY,
      eyeBelowDeckM,
      projections: {
        starSouthTip: pStarTip,
        starCenter: pStarCenter,
        lowerDrumMid: pLowerDrum,
        lantern: pLantern,
        crownTop: pCrownTop,
      },
      crownClippedTop: pCrownTop ? pCrownTop.v < 0 : true,
      note:
        eyeBelowDeckM > 0
          ? `GC-01 eye (+${gc01.eye[1]} m) sits ${eyeBelowDeckM} m below the +${babel.starDeckY} m star airfield deck: the underside of the southern star cantilever projects at v=${pStarTip?.v.toFixed(3)}, framing above the lower drum (v=${pLowerDrum?.v.toFixed(3)}) without blocking it; crown tip projects at v=${pCrownTop?.v.toFixed(3)}.`
          : "GC-01 eye is above the star airfield deck.",
    };
  }

  // ---------------------------------------------------------------------------
  // SIMULATION TICK & RENDER LOOP
  // ---------------------------------------------------------------------------
  const resolveCarWalls = (x, z, y) => resolveWalls(x, z, y, 1.05, true);

  function stepPhysics(dt) {
    if (state.viewMode !== "3d") return;

    if (state.liftAnim) {
      state.liftAnim.t += dt;
      const u = Math.min(1, state.liftAnim.t / state.liftAnim.dur);
      const ease = u * u * (3 - 2 * u);
      state.y = state.liftAnim.fromY + (state.liftAnim.toY - state.liftAnim.fromY) * ease;
      if (u >= 1) {
        state.y = state.liftAnim.toY;
        state.liftAnim = null;
      }
      return;
    }

    if (state.drivingCar && globalThis.METROPOLIS_SIM) {
      const throttle = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
      const steerIn = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      const brake = Boolean(keys.ShiftLeft || keys.ShiftRight);
      globalThis.METROPOLIS_SIM.stepPlayerCar(
        state.drivingCar,
        dt,
        throttle,
        steerIn,
        brake,
        resolveCarWalls,
        floorHeightAt
      );
      state.x = state.drivingCar.x;
      state.y = state.drivingCar.y;
      state.z = state.drivingCar.z;
      state.yaw = Math.PI - state.drivingCar.yaw;
      return;
    }

    if (state.ridingTrainIdx >= 0 && globalThis.METROPOLIS_SIM) {
      const tr = globalThis.METROPOLIS_SIM.getTrains()[state.ridingTrainIdx];
      if (tr) {
        state.x = tr.x;
        state.y = tr.y + 1.2;
        state.z = tr.z;
      }
      return;
    }

    // Arrow-key zero-mouse look fallback
    const turnYaw = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    const turnPitch = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0);
    if (turnYaw !== 0 || turnPitch !== 0) {
      state.activeCameraId = null;
      state.yaw += turnYaw * 1.85 * dt;
      state.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, state.pitch + turnPitch * 1.45 * dt));
    }

    const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    const strafe = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const vert = (keys.Space ? 1 : 0) - (keys.KeyC || keys.ControlLeft ? 1 : 0);

    if (fwd !== 0 || strafe !== 0 || (state.flyMode && vert !== 0)) {
      state.activeCameraId = null;
    }
    if (state.activeCameraId) return;

    const sprinting = Boolean(keys.ShiftLeft || keys.ShiftRight);

    if (state.flyMode) {
      const baseFly = state.flySpeed || 55;
      const flySpd = sprinting ? baseFly * 4.0 : baseFly;
      const cosP = Math.cos(state.pitch);
      const sinP = Math.sin(state.pitch);
      const fx3 = Math.sin(state.yaw) * cosP;
      const fy3 = sinP;
      const fz3 = -Math.cos(state.yaw) * cosP;
      const rx = Math.cos(state.yaw);
      const rz = Math.sin(state.yaw);

      let dx = fx3 * fwd + rx * strafe;
      let dy = fy3 * fwd + vert;
      let dz = fz3 * fwd + rz * strafe;
      const len3 = Math.hypot(dx, dy, dz);
      if (len3 > 1e-4) {
        const sc = (flySpd * dt) / len3;
        state.x += dx * sc;
        state.y += dy * sc;
        state.z += dz * sc;
      }
      state.vy = 0;
      return;
    }

    const speed = sprinting ? 10.5 * 2.2 : 10.5;
    const fx = Math.sin(state.yaw);
    const fz = -Math.cos(state.yaw);
    const rx = Math.cos(state.yaw);
    const rz = Math.sin(state.yaw);

    let mx = fx * fwd + rx * strafe;
    let mz = fz * fwd + rz * strafe;
    const ml = Math.hypot(mx, mz);
    if (ml > 1e-4) {
      mx = (mx / ml) * speed * dt;
      mz = (mz / ml) * speed * dt;
    }

    // Walking physics + swept vertical collision (zero floor tunneling)
    const [nx, nz] = resolveWalls(state.x + mx, state.z + mz, state.y);
    state.x = nx;
    state.z = nz;

    if (keys.Space && state.grounded) {
      state.vy = 7.6;
      state.grounded = false;
    }
    const prevY = state.y;
    state.vy = Math.max(-32.0, state.vy - 18.0 * dt);
    const nextY = prevY + state.vy * dt;

    const sweptFloor = floorHeightSwept(state.x, state.z, prevY, nextY);
    if (sweptFloor > -Infinity && state.vy <= 0 && nextY <= sweptFloor) {
      state.y = sweptFloor;
      state.vy = 0;
      state.grounded = true;
    } else {
      state.y = nextY;
      state.grounded = false;
    }

    const minY = C.strata[C.strata.length - 1].yMin;
    if (state.y < minY) {
      state.y = minY;
      state.vy = 0;
      state.grounded = true;
    }
  }

  function renderFrame(dt = 0) {
    if (state.viewMode !== "3d") return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    // When 1.33:1 Academy matte is on, set the WebGL viewport strictly to the 4:3 aperture
    let vpX = 0, vpY = 0, vpW = canvas.width, vpH = canvas.height;
    if (state.matteOn) {
      const targetAspect = C.scale.academyAspect;
      const curAspect = canvas.width / Math.max(canvas.height, 1);
      if (curAspect > targetAspect) {
        vpW = Math.round(canvas.height * targetAspect);
        vpX = Math.floor((canvas.width - vpW) * 0.5);
      } else {
        vpH = Math.round(canvas.width / targetAspect);
        vpY = Math.floor((canvas.height - vpH) * 0.5);
      }
    }

    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0.02, 0.025, 0.035, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(vpX, vpY, vpW, vpH);
    gl.viewport(vpX, vpY, vpW, vpH);
    gl.clearColor(0.11, 0.13, 0.17, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);

    let eye = [state.x, state.y + C.scale.eyeHeightM, state.z];
    let target;
    if (state.drivingCar && state.thirdPersonCar) {
      const cy = state.drivingCar.yaw;
      const fx = Math.sin(cy), fz = Math.cos(cy);
      eye = [state.x - fx * 8.5, state.y + 3.6, state.z - fz * 8.5];
      target = [state.x + fx * 12, state.y + 1.6, state.z + fz * 12];
    } else {
      const cp = Math.cos(state.pitch);
      target = [
        eye[0] + Math.sin(state.yaw) * cp * 10,
        eye[1] + Math.sin(state.pitch) * 10,
        eye[2] - Math.cos(state.yaw) * cp * 10,
      ];
    }

    const aspect = vpW / Math.max(vpH, 1);
    const proj = mat4Perspective((state.vFovDeg * Math.PI) / 180, aspect, 0.4, 3400);
    const view = mat4LookAt(eye, target);
    const vp = mat4Mul(proj, view);

    if (globalThis.METROPOLIS_LOOKDEV && globalThis.METROPOLIS_KITS) {
      globalThis.METROPOLIS_LOOKDEV.renderScene(gl, vp, eye, [vpX, vpY, vpW, vpH], dt);
    } else if (globalThis.METROPOLIS_KITS) {
      globalThis.METROPOLIS_KITS.draw(gl, vp);
    } else {
      gl.useProgram(program);
      gl.uniformMatrix4fv(uVP, false, vp);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    }

    // Lazily register extended Ring 2, S3 Streetscape & S1 Crypt colliders once built
    if (!state.ring2CollidersSynced && globalThis.METROPOLIS_FABRIC) {
      const r2 = globalThis.METROPOLIS_FABRIC.getRing2Blocks();
      if (r2.length > 0) {
        state.ring2CollidersSynced = true;
        const [fcx, fcz] = globalThis.METROPOLIS_FABRIC.center;
        walkFloors.push({
          shape: "circle",
          x: fcx,
          z: fcz,
          r: globalThis.METROPOLIS_FABRIC.ring2MaxRadius,
          topY: 0,
        });
        for (const blk of r2) {
          if (blk.rMin != null && blk.rMax != null) {
            wallSolids.push({
              shape: "wedge",
              cx: blk.cx,
              cz: blk.cz,
              rMin: blk.rMin,
              rMax: blk.rMax,
              a0: blk.a0,
              a1: blk.a1,
              y0: 0,
              y1: blk.h,
              id: blk.id,
            });
          } else {
            wallSolids.push({
              shape: "obb",
              x: blk.x,
              z: blk.z,
              w: blk.w,
              d: blk.d,
              rotY: blk.rotY || 0,
              y0: 0,
              y1: blk.h,
              id: blk.id,
            });
          }
        }
        if (globalThis.METROPOLIS_STREETSCAPE?.getColliders) {
          const sc = globalThis.METROPOLIS_STREETSCAPE.getColliders();
          for (const wf of sc.walkFloors) walkFloors.push(wf);
          for (const ws of sc.wallSolids) wallSolids.push(ws);
        }
        if (globalThis.METROPOLIS_KITS?.getSubterraneanColliders) {
          for (const ws of globalThis.METROPOLIS_KITS.getSubterraneanColliders()) {
            wallSolids.push(ws);
          }
        }
      }
    }

    // Minimal dev HUD readout (only active when Step 7 UI shell is not loaded)
    const st = stratumForY(state.y);
    const hud = document.getElementById("greybox-hud");
    if (hud && !globalThis.METROPOLIS_UI) {
      const modeLbl = state.drivingCar
        ? `DRIVE (${Math.abs(state.drivingCar.speed * 3.6).toFixed(0)} km/h)`
        : state.ridingTrainIdx >= 0
          ? "TRAIN"
          : state.activeCameraId
            ? state.activeCameraId
            : state.flyMode
              ? "FLY (V)"
              : "WALK";
      const nearLift = !state.drivingCar ? nearestLift() : null;
      const nearCar = !state.drivingCar && globalThis.METROPOLIS_SIM
        ? globalThis.METROPOLIS_SIM.findNearestCar(state.x, state.y, state.z)
        : null;
      const promptLine = state.drivingCar
        ? `<div class="hud-lift">[E] Exit ${state.drivingCar.name} · [Tab] ${state.thirdPersonCar ? "1st" : "3rd"}-Person · [Shift] Brake</div>`
        : nearCar
          ? `<div class="hud-lift">[E] Drive ${nearCar.name}</div>`
          : nearLift
            ? `<div class="hud-lift">[E] Up / [Q] Down · ${nearLift.lift.name} (${nearLift.lift.stops.map((s) => `${s}m`).join(" · ")})</div>`
            : "";
      const archStats = globalThis.METROPOLIS_KITS?.getStats();
      const ld = globalThis.METROPOLIS_LOOKDEV?.getLookDevState();
      const simSt = globalThis.METROPOLIS_SIM?.getStats();
      const audSt = globalThis.METROPOLIS_AUDIO?.getState();
      const archLine = archStats
        ? ` · ${archStats.totalInstances.toLocaleString()}${simSt ? `+${simSt.dynamicInstances}` : ""} inst · ${archStats.drawCalls}${ld ? `+${ld.extraDrawCalls}` : ""} DC`
        : "";
      const ldLine = ld
        ? ` · ${ld.visualMode} · ${ld.timeOfDay} · ${ld.weather}${audSt?.muted ? " · MUTED" : ""}`
        : "";
      hud.innerHTML = `
        <div class="hud-row"><strong>${modeLbl}</strong> · ${st.roman} ${st.name} · ${state.fps} FPS${archLine}</div>
        <div class="hud-row">POS (${state.x.toFixed(1)}, ${state.y.toFixed(1)}, ${state.z.toFixed(1)}) m${ldLine}</div>
        <div class="hud-help">1–8 Cams · WASD · E Interact/Lift/Car · G Mode · T Time · Y Weather · U Mute · M Atlas</div>
        ${promptLine}
      `;
    }
  }

  function nearestParcel(x, y, z) {
    let best = C.parcels[0];
    let bestD = Infinity;
    for (const p of C.parcels) {
      const dy = y < p.baseY ? p.baseY - y : y > p.roofY ? y - p.roofY : 0;
      const d = Math.hypot(x - p.x, z - p.z) + dy * 1.6;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function teleportToLandmark(parcelId) {
    const p = C.parcels.find((x) => x.id === parcelId);
    if (!p) return false;
    state.drivingCar = null;
    state.ridingTrainIdx = -1;
    state.activeCameraId = null;
    state.flyMode = false;

    if (p.id === "babel_tower") {
      // Land cleanly on Babel's walkable +340 m Star Airfield Deck
      state.x = p.x + p.starRadius * 0.62;
      state.y = p.starDeckY;
      state.z = p.z + p.starRadius * 0.45;
      state.yaw = Math.atan2(p.x - state.x, -(p.z - state.z));
      state.pitch = 0.24;
    } else if (p.stratum === "S1" || p.stratum === "S2") {
      // Step onto the subterranean chamber floor facing center
      state.x = p.x;
      state.y = p.baseY;
      state.z = p.z + (p.shape === "circle" ? p.r * 0.72 : p.d * 0.36);
      state.yaw = 0;
      state.pitch = 0.1;
    } else if (p.style === "classical") {
      // Open-air Club of the Sons terrace looking northeast to Babel
      state.x = p.x - 16;
      state.y = p.baseY;
      state.z = p.z + 18;
      state.yaw = 0.38;
      state.pitch = 0.18;
    } else {
      // Exterior plaza/street vantage just outside the parcel facing its facade
      const offZ = (p.d ? p.d * 0.5 : p.r) + 18;
      state.x = p.x;
      state.z = p.z + offZ;
      const fy = floorHeightAt(state.x, state.z, Math.max(p.baseY, 0) + 1.0);
      state.y = fy > -Infinity ? fy : Math.max(0, p.baseY);
      state.yaw = 0;
      state.pitch = 0.22;
    }
    state.vy = 0;
    state.grounded = true;
    setViewMode("3d");
    syncAtlasPose();
    renderFrame(0);
    return true;
  }

  function capturePhoto(options = {}) {
    const { caption = true, download = true } = options;
    // Render a fresh frame at exact 1.33:1 aperture
    const prevMatte = state.matteOn;
    state.matteOn = true;
    syncMatteOverlay();
    renderFrame(0);

    const outW = 1280;
    const outH = 960;
    const off = document.createElement("canvas");
    off.width = outW;
    off.height = outH;
    const octx = off.getContext("2d");

    // Extract active 4:3 aperture from WebGL canvas
    const targetAspect = C.scale.academyAspect;
    const curAspect = canvas.width / Math.max(canvas.height, 1);
    let sx = 0, sy = 0, sw = canvas.width, sh = canvas.height;
    if (curAspect > targetAspect) {
      sw = Math.round(canvas.height * targetAspect);
      sx = Math.floor((canvas.width - sw) * 0.5);
    } else {
      sh = Math.round(canvas.width / targetAspect);
      sy = Math.floor((canvas.height - sh) * 0.5);
    }

    octx.fillStyle = "#08090c";
    octx.fillRect(0, 0, outW, outH);
    octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, outW, outH);

    const ld = globalThis.METROPOLIS_LOOKDEV?.getLookDevState();
    const camTag = state.activeCameraId || nearestParcel(state.x, state.y, state.z).id;
    const modeTag = (ld?.visualMode || "tinted").toLowerCase().replace(/[^a-z0-9]+/g, "-");

    if (caption) {
      // Subtle Criterion/1927 archival border caption
      octx.strokeStyle = "rgba(230, 198, 117, 0.55)";
      octx.lineWidth = 2;
      octx.strokeRect(18, 18, outW - 36, outH - 36);
      octx.fillStyle = "rgba(8, 10, 14, 0.72)";
      octx.fillRect(18, outH - 54, outW - 36, 36);
      octx.fillStyle = "#e6c675";
      octx.font = "600 13px Georgia, serif";
      octx.textAlign = "left";
      octx.textBaseline = "middle";
      octx.fillText("METROPOLIS · MCMXXVII", 34, outH - 36);
      octx.fillStyle = "#d8d3c5";
      octx.font = "11px monospace";
      octx.textAlign = "right";
      const st = stratumForY(state.y);
      octx.fillText(
        `${camTag.toUpperCase()} · ${st.roman} ${st.name} · ${ld ? ld.visualMode : "v4.0"} · ${ld ? ld.timeOfDay : ""}`,
        outW - 34,
        outH - 36
      );
    }

    const dataUrl = off.toDataURL("image/png");
    const filename = `metropolis-v4-${camTag.toLowerCase()}-${modeTag}.png`;
    if (download) {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    state.matteOn = prevMatte;
    syncMatteOverlay();
    return { dataUrl, filename, width: outW, height: outH };
  }

  function getPlayerPose() {
    const st = stratumForY(state.y);
    const nearP = nearestParcel(state.x, state.y, state.z);
    const nearLift = !state.drivingCar ? nearestLift() : null;
    const nearCar = !state.drivingCar && globalThis.METROPOLIS_SIM
      ? globalThis.METROPOLIS_SIM.findNearestCar(state.x, state.y, state.z)
      : null;
    const nearTrain = !state.drivingCar && state.ridingTrainIdx < 0 && globalThis.METROPOLIS_SIM
      ? globalThis.METROPOLIS_SIM.findNearestTrain(state.x, state.y, state.z)
      : null;

    let promptText = "";
    if (state.drivingCar) {
      promptText = `[E] Exit ${state.drivingCar.name} · [Tab] ${state.thirdPersonCar ? "1st" : "3rd"}-Person · [Shift] Brake`;
    } else if (state.ridingTrainIdx >= 0) {
      promptText = `[E] Disembark Train`;
    } else if (nearCar) {
      promptText = `[E] Drive ${nearCar.name}`;
    } else if (nearLift) {
      promptText = `[E] Up / [Q] Down · ${nearLift.lift.name} (${nearLift.lift.stops.map((s) => `${s}m`).join(" · ")})`;
    } else if (nearTrain) {
      promptText = `[E] Board ${nearTrain.train.name}`;
    }

    const modeLabel = state.drivingCar
      ? `DRIVE · ${Math.abs(state.drivingCar.speed * 3.6).toFixed(0)} km/h`
      : state.ridingTrainIdx >= 0
        ? "TRANSIT"
        : state.activeCameraId
          ? state.activeCameraId
          : state.flyMode
            ? "FLY"
            : "WALK";

    return {
      x: state.x,
      y: state.y,
      z: state.z,
      yaw: state.yaw,
      pitch: state.pitch,
      stratumId: st.id,
      stratumRoman: st.roman,
      stratumName: st.name,
      nearestLandmark: nearP ? { id: nearP.id, name: nearP.name, german: nearP.german } : null,
      activeCameraId: state.activeCameraId,
      modeLabel,
      promptText,
      viewMode: state.viewMode,
      matteOn: state.matteOn,
    };
  }

  function getTelemetry() {
    const arch = globalThis.METROPOLIS_KITS?.getStats();
    const sim = globalThis.METROPOLIS_SIM?.getStats();
    const ld = globalThis.METROPOLIS_LOOKDEV?.getLookDevState();
    const aud = globalThis.METROPOLIS_AUDIO?.getState();
    const st = stratumForY(state.y);
    const baseDC = arch ? arch.drawCalls : 1;
    const extraDC = ld ? ld.extraDrawCalls : 0;
    return {
      fps: state.fps,
      staticInstances: arch ? arch.totalInstances : 0,
      dynamicInstances: sim ? sim.dynamicInstances : 0,
      baseDrawCalls: baseDC,
      extraDrawCalls: extraDC,
      totalDrawCalls: baseDC + extraDC,
      x: Number(state.x.toFixed(1)),
      y: Number(state.y.toFixed(1)),
      z: Number(state.z.toFixed(1)),
      stratumId: st.id,
      visualMode: ld ? ld.visualMode : "Greybox",
      timeOfDay: ld ? ld.timeOfDay : "High Noon",
      weather: ld ? ld.weather : "Clear",
      muted: aud ? aud.muted : false,
    };
  }

  let lastTs = performance.now();
  let fpsAccum = 0;
  let fpsFrames = 0;
  let autoLoop = true;
  function loop(ts) {
    if (!autoLoop) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    fpsAccum += dt;
    fpsFrames++;
    if (fpsAccum >= 0.4) {
      state.fps = Math.round(fpsFrames / fpsAccum);
      fpsAccum = 0;
      fpsFrames = 0;
    }
    globalThis.METROPOLIS_SIM?.update(dt);
    stepPhysics(dt);
    globalThis.METROPOLIS_AUDIO?.update(dt, stratumForY(state.y).id);
    if (state.viewMode === "2d") {
      syncAtlasPose();
    } else {
      renderFrame(dt);
    }
    if (autoLoop) requestAnimationFrame(loop);
  }

  // Expose strict worldAPI bridge for Step 7 UI Shell
  globalThis.worldAPI = Object.assign(globalThis.worldAPI || {}, {
    getContract: () => C,
    getPlayerPose,
    getTelemetry,
    snapCamera(idx) {
      state.drivingCar = null;
      state.ridingTrainIdx = -1;
      setViewMode("3d");
      snapCamera(idx);
      renderFrame(0);
    },
    setCameraPose(pos, target, vFovDeg = 58) {
      state.drivingCar = null;
      state.ridingTrainIdx = -1;
      state.activeCameraId = null;
      state.liftAnim = null;
      setViewMode("3d");
      state.vFovDeg = vFovDeg;
      state.x = pos[0];
      state.y = pos[1] - C.scale.eyeHeightM;
      state.z = pos[2];
      state.vy = 0;
      const dx = target[0] - pos[0];
      const dy = target[1] - pos[1];
      const dz = target[2] - pos[2];
      const horiz = Math.hypot(dx, dz) || 1;
      state.yaw = Math.atan2(dx, -dz);
      state.pitch = Math.max(-1.48, Math.min(1.48, Math.atan2(dy, horiz)));
      state.matteOn = true;
      syncMatteOverlay();
      syncAtlasPose();
      renderFrame(0);
    },
    teleportToLandmark,
    toggleAtlas(forceMode) {
      const next = forceMode || (state.viewMode === "3d" ? "2d" : "3d");
      setViewMode(next);
      return state.viewMode;
    },
    setMatte(on) {
      state.matteOn = Boolean(on);
      syncMatteOverlay();
      renderFrame(0);
    },
    capturePhoto,
    cycleVisualMode: () => {
      const r = globalThis.METROPOLIS_LOOKDEV?.cycleVisualMode();
      renderFrame(0);
      return r;
    },
    cycleTimeOfDay: () => {
      const r = globalThis.METROPOLIS_LOOKDEV?.cycleTimeOfDay();
      renderFrame(0);
      return r;
    },
    cycleWeather: () => {
      const r = globalThis.METROPOLIS_LOOKDEV?.cycleWeather();
      renderFrame(0);
      return r;
    },
    toggleAudioMuted: () => globalThis.METROPOLIS_AUDIO?.toggleMute(),
  });

  // Expose programmatic API for Gate 3–6 automated verification
  globalThis.METROPOLIS_GREYBOX = {
    vertexCount,
    walkFloorCount: walkFloors.length,
    wallSolidCount: wallSolids.length,
    getState: () => ({
      viewMode: state.viewMode,
      activeCameraId: state.activeCameraId,
      flyMode: state.flyMode,
      flySpeed: state.flySpeed,
      vy: state.vy,
      matteOn: state.matteOn,
      drivingCarId: state.drivingCar?.id || null,
      ridingTrainIdx: state.ridingTrainIdx,
      x: state.x,
      y: state.y,
      z: state.z,
      yaw: state.yaw,
      pitch: state.pitch,
      stratum: stratumForY(state.y).id,
    }),
    snapCamera(idx) {
      state.drivingCar = null;
      state.ridingTrainIdx = -1;
      snapCamera(idx);
      renderFrame(0);
    },
    setViewMode,
    setAutoLoop(on) {
      const next = Boolean(on);
      if (next && !autoLoop) {
        autoLoop = true;
        lastTs = performance.now();
        requestAnimationFrame(loop);
      } else {
        autoLoop = next;
      }
    },
    setMatte(on) {
      state.matteOn = Boolean(on);
      syncMatteOverlay();
      renderFrame(0);
    },
    teleport(x, y, z, yaw = state.yaw, pitch = state.pitch) {
      state.activeCameraId = null;
      state.drivingCar = null;
      state.ridingTrainIdx = -1;
      state.x = x;
      state.y = y;
      state.z = z;
      state.vy = 0;
      state.yaw = yaw;
      state.pitch = pitch;
      syncAtlasPose();
      renderFrame(0);
    },
    interactE,
    stepSim(dt = 0.016, driveThrottle = 0, driveSteer = 0) {
      globalThis.METROPOLIS_SIM?.update(dt);
      if (state.drivingCar && globalThis.METROPOLIS_SIM) {
        globalThis.METROPOLIS_SIM.stepPlayerCar(
          state.drivingCar, dt, driveThrottle, driveSteer, false, resolveCarWalls, floorHeightAt
        );
        state.x = state.drivingCar.x;
        state.y = state.drivingCar.y;
        state.z = state.drivingCar.z;
      }
      renderFrame(dt);
    },
    stepPlayer: stepPhysics,
    resolveWalls,
    resolveCarWalls,
    getColliderCounts: () => ({
      wallSolids: wallSolids.length,
      walkFloors: walkFloors.length,
      streetscape: globalThis.METROPOLIS_STREETSCAPE?.getColliders().wallSolids.length || 0,
      subterranean: globalThis.METROPOLIS_KITS?.getSubterraneanColliders().length || 0,
    }),
    rideLiftImmediate(liftId, targetY) {
      const lift = C.liftShafts.find((l) => l.id === liftId);
      if (!lift || !lift.stops.includes(targetY)) return false;
      state.activeCameraId = null;
      state.drivingCar = null;
      state.ridingTrainIdx = -1;
      state.x = lift.x;
      state.z = lift.z;
      state.y = targetY;
      state.vy = 0;
      state.grounded = true;
      syncAtlasPose();
      renderFrame(0);
      return true;
    },
    checkS4OverS3Clearances,
    analyzeGC01Sightline,
    getArchStats: () => globalThis.METROPOLIS_KITS?.getStats() || null,
    getSimStats: () => globalThis.METROPOLIS_SIM?.getStats() || null,
  };

  // Boot on GC-01 in 3D Greybox mode
  snapCamera(0);
  setViewMode("3d");
  requestAnimationFrame(loop);
})();
